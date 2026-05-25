const { InteractionContextType, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ApplicationCommandType, ApplicationCommandOptionType, PermissionsBitField } = require('discord.js');

module.exports = {
    name: 'sanction',
    description: "Affiche le leaderboard des avertissements avec pagination.",
    category: "Moderation",
    ownerOnly: false,
    cooldown: 3000,
    disable: false,
    type: ApplicationCommandType.ChatInput,
    default_member_permissions: [PermissionsBitField.Flags.ManageMessages],
    default_bot_permissions: [PermissionsBitField.Flags.EmbedLinks, PermissionsBitField.Flags.SendMessages],
    contexts: [InteractionContextType.Guild],
    options: [
        {
            name: 'afficher',
            description: 'Afficher la liste des sanctions sur le serveur.',
            type: 1,
            options: [
                {
                    name: 'user',
                    description: 'Vous voulez voir les sanctions de quel membre ?',
                    type: ApplicationCommandOptionType.User,
                    required: false
                },
            ],
        },
        {
            name: 'supprimer',
            description: 'Supprimer une sanction d\'un membre.',
            type: 1,
            options: [
                {
                    name: 'code',
                    description: 'Entrer le code de la sanction',
                    type: ApplicationCommandOptionType.String,
                    required: true
                },
            ],
        },
        {
            name: 'reinitialiser_membres',
            description: 'Réintialiser les sanctions d\'un membre.',
            type: 1,
            options: [
                {
                    name: 'user',
                    description: 'De quel membres voulez-vous réinitialiser les sanctions ?',
                    type: ApplicationCommandOptionType.User,
                    required: true
                },
            ],
        },
        {
            name: 'reinitialiser_server',
            description: 'Réintialiser les sanctions du serveur.',
            type: 1,
        },
    ],
    run: async (client, interaction) => {
        const command = interaction.options.getSubcommand()

        // Defer the reply to prevent timeout for long operations
        await interaction.deferReply();

        if (command === "afficher") {
            const data = client.db('guild', interaction.guildId);

            if (!data.Sanctions || !data.Sanctions.Mod) {
                const ErrorDonnesVides = new EmbedBuilder()
                    .setAuthor({ name: "Affichage  des sanctions", iconURL: client.config.footer.icon_url })
                    .setDescription(`${client.config.emoji.no} Les données de sanctions sont vides ou mal formatées.`)
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                    .setTimestamp();
                return interaction.editReply({ embeds: [ErrorDonnesVides] });
            }

            const selectedUser = interaction.options.getUser("user");

            let leaderboard = Object.entries(data.Sanctions.Mod)
                .map(([userId, sanctions]) => ({
                    userId,
                    warnCount: sanctions.length,
                    sanctionsDetails: sanctions.map(sanction => ({
                        username: sanction.username,
                        moderatorId: sanction.moderatorId,
                        staffname: sanction.staffname,
                        type: sanction.type,
                        reason: sanction.reason,
                        date: sanction.date,
                        code: sanction.code
                    }))
                }))
                .sort((a, b) => b.warnCount - a.warnCount);

            if (selectedUser) {
                leaderboard = leaderboard.filter(entry => entry.userId === selectedUser.id);
            }

            if (leaderboard.length === 0) {
                const NoDonnesUserFind = new EmbedBuilder()
                    .setAuthor({ name: "Affichage  des sanctions", iconURL: client.config.footer.icon_url })
                    .setDescription(`${client.config.emoji.no} Aucune sanction trouvée pour cet utilisateur.`)
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                    .setTimestamp();
                return interaction.editReply({ embeds: [NoDonnesUserFind] });
            }

            const sanctionsPerPage = 5;
            const pages = [];
            leaderboard.forEach(entry => {
                entry.sanctionsDetails.forEach(sanction => {
                    pages.push({
                        userId: entry.userId,
                        warnCount: entry.warnCount,
                        ...sanction
                    });
                });
            });

            const totalPages = Math.ceil(pages.length / sanctionsPerPage);
            let currentPage = 0;

            const embed = new EmbedBuilder()
                .setColor(client.color)
                .setAuthor({ name: `Historique des sanctions | Page ${currentPage + 1}/${totalPages}`, iconURL: client.config.footer.icon_url })
                .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url });

            const startIndex = currentPage * sanctionsPerPage;
            const endIndex = startIndex + sanctionsPerPage;
            const currentSanctions = pages.slice(startIndex, endIndex);

            for (const sanction of currentSanctions) {
                let user, userc, moderator, moderatorc;
                try {
                    user = await interaction.guild.members.fetch(sanction.userId);
                    userc = user.user;
                } catch (error) {
                    userc = await client.users.fetch(sanction.userId);
                }

                try {
                    moderatorc = await client.users.fetch(sanction.moderatorId);
                } catch (error) {
                    moderatorc = { username: "Inconnu", id: "Inconnu" };
                }

                embed.addFields({
                    name: `${sanction.type} - ${sanction.date}`,
                    value: `>>> Utilisateur: ${sanction.username} \`\`${sanction?.userId}\`\` \nModérateur: ${sanction.staffname} \`\`${sanction.moderatorId}\`\` \nRaison : ${sanction.reason}\nCode : \`\`${sanction.code}\`\``,
                    inline: false
                });
            }

            const buttons = new ActionRowBuilder()
                .addComponents(
                    new ButtonBuilder()
                        .setCustomId('previous_page')
                        .setLabel('⬅️ Précédent')
                        .setStyle(ButtonStyle.Primary)
                        .setDisabled(currentPage === 0),
                    new ButtonBuilder()
                        .setCustomId('next_page')
                        .setLabel('➡️ Suivant')
                        .setStyle(ButtonStyle.Primary)
                        .setDisabled(currentPage === totalPages - 1)
                );

            await interaction.editReply({
                embeds: [embed],
                components: [buttons],
            });

            const filter = i => i.user.id === interaction.user.id;
            const collector = interaction.channel.createMessageComponentCollector({ filter, time: 60000 });

            collector.on('collect', async i => {
                if (i.replied || i.deferred) {
                    return;
                }

                await i.deferUpdate();

                if (i.customId === 'previous_page' && currentPage > 0) {
                    currentPage--;
                } else if (i.customId === 'next_page' && currentPage < totalPages - 1) {
                    currentPage++;
                }

                const updatedEmbed = new EmbedBuilder()
                    .setColor(client.color)
                    .setAuthor({ name: `Historique des sanctions | Page ${currentPage + 1}/${totalPages}`, iconURL: client.config.footer.icon_url })
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url });

                const updatedStartIndex = currentPage * sanctionsPerPage;
                const updatedEndIndex = updatedStartIndex + sanctionsPerPage;
                const updatedSanctions = pages.slice(updatedStartIndex, updatedEndIndex);

                for (const sanction of updatedSanctions) {
                    let user, userc, moderator, moderatorc;
                    try {
                        user = await interaction.guild.members.fetch(sanction.userId);
                        userc = user.user;
                    } catch (error) {
                        userc = await client.users.fetch(sanction.userId);
                    }

                    try {
                        moderatorc = await client.users.fetch(sanction.moderatorId);
                    } catch (error) {
                        moderatorc = { username: "Inconnu", id: "Inconnu" };
                    }

                    updatedEmbed.addFields({
                        name: `${sanction.type} - ${sanction.date}`,
                        value: `>>> Utilisateur: ${sanction.username} \`\`${sanction.userId}\`\` \nModérateur: ${sanction.staffname} \`\`${sanction.moderatorId}\`\` \nRaison : ${sanction.reason}\nCode : \`\`${sanction.code}\`\``,
                        inline: false
                    });
                }

                await i.editReply({
                    embeds: [updatedEmbed],
                    components: [
                        new ActionRowBuilder()
                            .addComponents(
                                new ButtonBuilder()
                                    .setCustomId('previous_page')
                                    .setLabel('⬅️ Précédent')
                                    .setStyle(ButtonStyle.Primary)
                                    .setDisabled(currentPage === 0),
                                new ButtonBuilder()
                                    .setCustomId('next_page')
                                    .setLabel('➡️ Suivant')
                                    .setStyle(ButtonStyle.Primary)
                                    .setDisabled(currentPage === totalPages - 1)
                            )
                    ]
                });
            });

            collector.on('end', async () => {
                await interaction.editReply({
                    components: [
                        new ActionRowBuilder()
                            .addComponents(
                                new ButtonBuilder()
                                    .setCustomId('previous_page')
                                    .setLabel('⬅️ Précédent')
                                    .setStyle(ButtonStyle.Primary)
                                    .setDisabled(true),
                                new ButtonBuilder()
                                    .setCustomId('next_page')
                                    .setLabel('➡️ Suivant')
                                    .setStyle(ButtonStyle.Primary)
                                    .setDisabled(true)
                            )
                    ]
                });
            });
        }
        if (command === "supprimer") {
            const code = interaction.options.getString('code');

            const ownersData = client.db('owners', 'owners.json');
            const data = client.db('guild', interaction.guildId);

            if (!data.Sanctions || !data.Sanctions.Mod) {
                const NoSanctionFind = new EmbedBuilder()
                    .setAuthor({ name: "Supression  des sanctions", iconURL: client.config.footer.icon_url })
                    .setDescription(`${client.config.emoji.no} Aucune sanction trouvée pour ce serveur.`)
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                    .setTimestamp();
                return interaction.editReply({ embeds: [NoSanctionFind] });
            }

            let sanctionFound = false;
            for (const userId in data.Sanctions.Mod) {
                const sanctions = data.Sanctions.Mod[userId];

                const index = sanctions.findIndex(s => s.code === code);
                if (index !== -1) {
                    if (userId === interaction.user.id && !Object.values(ownersData).includes(interaction.user.id)) {
                        const NoDeleteYourSanctions = new EmbedBuilder()
                            .setAuthor({ name: "Supression  des sanctions", iconURL: client.config.footer.icon_url })
                            .setDescription(`${client.config.emoji.no} Vous ne pouvez pas supprimer vos propres avertissements.`)
                            .setColor(client.color)
                            .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                            .setTimestamp();
                        return interaction.editReply({ embeds: [NoDeleteYourSanctions] });
                    }

                    const sanction = sanctions[index];
                    try {
                        user = await interaction.guild.members.fetch(sanction.userId);
                        userc = await client.users.fetch(sanction.userId);
                    } catch (error) {
                        user = await client.users.fetch(sanction.userId);
                    }

                    try {
                        moderator = await interaction.guild.members.fetch(sanction.moderatorId);
                        moderatorc = await client.users.fetch(sanction.moderatorId);
                    } catch (error) {
                        moderatorc = await client.users.fetch(sanction.moderatorId);
                    }

                    const Succes_Delete = new EmbedBuilder()
                        .setAuthor({ name: "Supression  des sanctions", iconURL: client.config.footer.icon_url })
                        .setThumbnail(user?.displayAvatarURL({ dynamic: true, size: 4096, format: "png" }) || null)
                        .addFields(
                            {
                                name: "**Informations de la sanction :**",
                                value: `**Type:** \`\`${sanction.type}\`\`\n**Raison:** ${sanction.reason}\n**Code:** \`\`${sanction.code}\`\`\n**Date:** <t:${sanction.timestamps}> <t:${sanction.timestamps}:R>`,
                                inline: false,
                            },
                            {
                                name: "**Informations de l'accusé :**",
                                value: `${user ? `**User:** <@${user.id ? user.id : user.id}>\n**Username:** \`\`${user ? user.username : "Introuvale"}\`\`\n**Nom global:** \`\`${user ? user.globalName : "Introuvable"}\`\`\n**ID:** \`\`${user ? user.id : "Introuvable"}\`\`` : "Personne"}`,
                                inline: false,
                            },
                            {
                                name: "**Informations du modérateur :**",
                                value: `${moderator ? `**User:** <@${moderator.id ? moderator.id : moderatorc.id}>\n**Username:** \`\`${moderator ? moderatorc.username : "Introuvale"}\`\`\n**Nom global:** \`\`${moderator ? moderatorc.globalName : "Introuvable"}\`\`\n**ID:** \`\`${moderator ? moderator.id : "Introuvable"}\`\`` : "Personne"}`,
                                inline: false,
                            },
                        )
                        .setColor(client.color)
                        .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                        .setTimestamp();

                    if (data.ChannelLogs && data.ChannelLogs['Avertissement']) {
                        interaction.guild.channels.cache.get(data.ChannelLogs['Avertissement'])?.send({ embeds: [Succes_Delete] });
                    }

                    interaction.editReply({ content: `${client.config.emoji.yes} La sanction a été supprimée avec succès.` });
                    sanctions.splice(index, 1);
                    sanctionFound = true;

                    if (sanctions.length === 0) {
                        delete data.Sanctions.Mod[userId];
                    }

                    break;
                }
            }

            if (!sanctionFound) {
                const ErrorNotSanctionsFindCode = new EmbedBuilder()
                    .setAuthor({ name: "Supression  des sanctions", iconURL: client.config.footer.icon_url })
                    .setDescription(`${client.config.emoji.no} Aucune sanction trouvée avec ce code.`)
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                    .setTimestamp();
                return interaction.editReply({ embeds: [ErrorNotSanctionsFindCode] });
            }

            try {
                client.save('guild', interaction.guildId);
            } catch (error) {
                console.log(error);
                const ErrorDeleteSanctionCode = new EmbedBuilder()
                    .setAuthor({ name: "Supression  des sanctions", iconURL: client.config.footer.icon_url })
                    .setDescription(`${client.config.emoji.no} Erreur lors de la suppression de la sanction.`)
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                    .setTimestamp();
                return interaction.editReply({ embeds: [ErrorDeleteSanctionCode] });
            }



        }
        if (command === "reinitialiser_membres") {
            const userId = interaction.options.getUser('user')?.id;

            const ownersData = client.db('owners', 'owners.json');
            const data = client.db('guild', interaction.guildId);

            if (!data.Sanctions || !data.Sanctions.Mod) {
                const NoSanctionFindServer = new EmbedBuilder()
                    .setAuthor({ name: "Supression  des sanctions", iconURL: client.config.footer.icon_url })
                    .setDescription(`${client.config.emoji.no} Aucune sanction trouvée pour ce serveur.`)
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                    .setTimestamp();
                return interaction.editReply({ embeds: [NoSanctionFindServer] });
            }

            if (!userId) {
                const FindUserDeleteSanction = new EmbedBuilder()
                    .setAuthor({ name: "Supression  des sanctions", iconURL: client.config.footer.icon_url })
                    .setDescription(`${client.config.emoji.no} Veuillez spécifier un utilisateur dont vous voulez supprimer les sanctions.`)
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                    .setTimestamp();
                return interaction.editReply({ embeds: [FindUserDeleteSanction] });
            }

            if (userId === interaction.user.id && !Object.values(ownersData).includes(interaction.user.id)) {
                const YouNotPermsDeleteYourSanction = new EmbedBuilder()
                    .setAuthor({ name: "Supression  des sanctions", iconURL: client.config.footer.icon_url })
                    .setDescription(`${client.config.emoji.no} Vous ne pouvez pas supprimer vos propres avertissements.`)
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                    .setTimestamp();
                return interaction.editReply({ embeds: [YouNotPermsDeleteYourSanction] });
            }

            if (!data.Sanctions.Mod[userId]) {
                const YourNotSanction = new EmbedBuilder()
                    .setAuthor({ name: "Supression  des sanctions", iconURL: client.config.footer.icon_url })
                    .setDescription(`${client.config.emoji.no} Aucune sanction trouvée pour cet utilisateur.`)
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                    .setTimestamp();
                return interaction.editReply({ embeds: [YourNotSanction] });
            }

            delete data.Sanctions.Mod[userId];

            try {
                client.save('guild', interaction.guildId);
            } catch (error) {
                console.log("Erreur lors de la sauvegarde des données des sanctions:", error);
                const ErrorDeleteSanction = new EmbedBuilder()
                    .setAuthor({ name: "Supression  des sanctions", iconURL: client.config.footer.icon_url })
                    .setDescription(`${client.config.emoji.no} Erreur lors de la suppression des sanctions.`)
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                    .setTimestamp();
                return interaction.editReply({ embeds: [ErrorDeleteSanction] });
            }

            const SuccesAllDeleteSanctionUsers = new EmbedBuilder()
                .setAuthor({ name: "Supression  des sanctions", iconURL: client.config.footer.icon_url })
                .setColor(client.color)
                .setDescription(`${client.config.emoji.yes} Toutes les sanctions de l'utilisateur <@${userId}> ont été supprimées avec succès.`)
                .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                .setTimestamp();
            return interaction.editReply({ embeds: [SuccesAllDeleteSanctionUsers] });
        }

        if (command === "reinitialiser_server") {

            const ownersData = client.db('owners', 'owners.json');
            const data = client.db('guild', interaction.guildId);
            
            if (!Object.values(ownersData).includes(interaction.user.id)) {
                const OwnerOnlyUseCommand = new EmbedBuilder()
                    .setAuthor({ name: "Supression  des sanctions", iconURL: client.config.footer.icon_url })
                    .setDescription(`${client.config.emoji.no} Seuls les propriétaires du bot peuvent réinitialiser toutes les sanctions.`)
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                    .setTimestamp();
                return interaction.editReply({ embeds: [OwnerOnlyUseCommand] });
            }


            data.Sanctions = {
                Blacklist: {},
                Mod: {}
            };

            try {
                client.save('guild', interaction.guildId);
            } catch (error) {
                console.log("Erreur lors de la sauvegarde des données des sanctions:", error);
                const ErrorReintilisationSanction = new EmbedBuilder()
                    .setAuthor({ name: "Supression  des sanctions", iconURL: client.config.footer.icon_url })
                    .setDescription(`${client.config.emoji.no} Erreur lors de la réinitialisation des sanctions.`)
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                    .setTimestamp();
                return interaction.editReply({ embeds: [ErrorReintilisationSanction] });
            }

            const success_embed = new EmbedBuilder()
                .setAuthor({ name: "Réinitialisation des sanctions", iconURL: client.config.footer.icon_url })
                .setDescription(`${client.config.emoji.yes} Toutes les sanctions du serveur ont été réinitialisées avec succès.`)
                .setColor(client.color)
                .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                .setTimestamp();
            interaction.editReply({ embeds: [success_embed] });
        }
    }
};
