const { EmbedBuilder, MessageFlags, ApplicationCommandOptionType, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    name: 'leaderboard',
    description: "Affiche le leaderboard choisi.",
    ownerOnly: false,
    cooldown: 3000,
    disable: false,
    default_member_permissions: [],
    default_permissions: [],
    options: [
        {
            name: "blacklist",
            description: "Affiche le leaderboard des blacklists",
            type: 1,
            options: [
                {
                    name: "type",
                    description: "Type d'affichage",
                    type: ApplicationCommandOptionType.String,
                    required: false,
                    choices: [
                        {
                            name: "Leaderboard (par modérateur)",
                            value: "leaderboard"
                        },
                        {
                            name: "Historique détaillé",
                            value: "history"
                        }
                    ]
                },
                {
                    name: "user",
                    description: "Sélectionner un utilisateur spécifique (pour l'historique)",
                    type: ApplicationCommandOptionType.User,
                    required: false
                }
            ]
        },
        {
            name: "claims",
            description: "Affiche le leaderboard des tickets claim",
            type: 1,
            options: []
        },
        {
            name: "bans",
            description: "Affiche le leaderboard des bans",
            type: 1,
            options: []
        }
    ],
    run: async (client, interaction) => {
        const command = interaction.options.getSubcommand();

        // Defer the reply to prevent timeout for long operations
        await interaction.deferReply();

        if (command === "blacklist") {
            const data = client.db('guild', interaction.guildId);

            if (!data) {
                return interaction.editReply({ content: "Aucune donnée trouvée pour ce serveur." });
            }

            let blacklistData = null;

            if (data.Sanctions && data.Sanctions.Blacklist) {
                blacklistData = data.Sanctions.Blacklist;
            }

            if (!blacklistData || Object.keys(blacklistData).length === 0) {
                const ErrorDonnesVides = new EmbedBuilder()
                    .setAuthor({ name: "Affichage des blacklists", iconURL: client.config.footer.icon_url })
                    .setDescription(`${client.config.emoji.no} Les données de blacklists sont vides ou mal formatées.\n\nStructure trouvée: \`${Object.keys(data).join(', ')}\``)
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                    .setTimestamp();
                return interaction.editReply({ embeds: [ErrorDonnesVides] });
            }

            const displayType = interaction.options.getString("type") || "leaderboard";
            const selectedUser = interaction.options.getUser("user");

            if (displayType === "leaderboard") {
                // Collecter toutes les blacklists avec leurs dates pour les trier chronologiquement
                const allBlacklists = [];

                Object.entries(blacklistData).forEach(([userId, blacklists]) => {
                    blacklists.forEach(blacklist => {
                        allBlacklists.push({
                            userId: userId,
                            username: blacklist.username,
                            reason: blacklist.reason,
                            date: blacklist.date,
                            dateObj: new Date(blacklist.date.split('/').reverse().join('-')) // Convertir DD/MM/YYYY en objet Date
                        });
                    });
                });

                if (allBlacklists.length === 0) {
                    const NoBlacklists = new EmbedBuilder()
                        .setAuthor({ name: "Leaderboard des blacklists", iconURL: client.config.footer.icon_url })
                        .setDescription(`${client.config.emoji.no} Aucune blacklist trouvée.`)
                        .setColor(client.color)
                        .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                        .setTimestamp();
                    return interaction.editReply({ embeds: [NoBlacklists] });
                }

                // Trier par date (du plus ancien au plus récent)
                allBlacklists.sort((a, b) => a.dateObj - b.dateObj);

                const leaderboard = allBlacklists.map((blacklist, index) => {
                    return `**${index + 1}.** ${blacklist.username} (<@${blacklist.userId}> | \`${blacklist.userId}\`) - **Raison :** ${blacklist.reason}`;
                });

                const embed = new EmbedBuilder()
                    .setTitle("⛔ Liste des blacklistes")
                    .setDescription(leaderboard.join("\n"))
                    .setColor(client.color)
                    .setFooter({ text: "Liste des blacklistes." })
                    .setTimestamp();

                await interaction.editReply({ embeds: [embed] });

            } else if (displayType === "history") {
                // Ancien système d'historique détaillé
                const blacklistsPerPage = 5;
                const pages = [];

                Object.entries(blacklistData).forEach(([userId, blacklists]) => {
                    // Si user spécifié, ne garder que ce userId
                    if (selectedUser && userId !== selectedUser.id) return;

                    blacklists.forEach(blacklist => {
                        pages.push({
                            userId,
                            username: blacklist.username,
                            moderatorId: blacklist.moderatorId,
                            staffname: blacklist.staffname,
                            type: blacklist.type || 'Blacklist',
                            reason: blacklist.reason,
                            date: blacklist.date,
                            code: blacklist.code || 'N/A',
                        });
                    });
                });

                if (pages.length === 0) {
                    const NoDonnesUserFind = new EmbedBuilder()
                        .setAuthor({ name: "Historique des blacklists", iconURL: client.config.footer.icon_url })
                        .setDescription(`${client.config.emoji.no} Aucune blacklist trouvée${selectedUser ? " pour cet utilisateur." : "."}`)
                        .setColor(client.color)
                        .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                        .setTimestamp();
                    return interaction.editReply({ embeds: [NoDonnesUserFind] });
                }

                const totalPages = Math.ceil(pages.length / blacklistsPerPage);
                let currentPage = 0;

                const generateEmbed = async (page) => {
                    const embed = new EmbedBuilder()
                        .setColor(client.color)
                        .setAuthor({ name: `Historique des blacklists | Page ${page + 1} / ${totalPages}`, iconURL: client.config.footer.icon_url })
                        .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                        .setTimestamp();

                    const start = page * blacklistsPerPage;
                    const end = start + blacklistsPerPage;
                    const pageItems = pages.slice(start, end);

                    for (const blacklist of pageItems) {
                        let moderatorName;
                        try {
                            const modUser = await client.users.fetch(blacklist.moderatorId);
                            moderatorName = modUser.username;
                        } catch {
                            moderatorName = blacklist.staffname || "Inconnu";
                        }

                        embed.addFields({
                            name: `${blacklist.type} - ${blacklist.date}`,
                            value: `>>> Utilisateur: ${blacklist.username} (\`${blacklist.userId}\`)\nModérateur: ${moderatorName} (\`${blacklist.moderatorId}\`)\nRaison : ${blacklist.reason}\nCode : \`${blacklist.code}\``,
                            inline: false
                        });
                    }
                    return embed; 
                };

                const buttonsRow = (page) =>
                    new ActionRowBuilder().addComponents(
                        new ButtonBuilder()
                            .setCustomId('previous_page')
                            .setLabel('⬅️ Précédent')
                            .setStyle(ButtonStyle.Primary)
                            .setDisabled(page === 0),
                        new ButtonBuilder()
                            .setCustomId('next_page')
                            .setLabel('➡️ Suivant')
                            .setStyle(ButtonStyle.Primary)
                            .setDisabled(page === totalPages - 1)
                    );

                const embed = await generateEmbed(currentPage);

                await interaction.editReply({
                    embeds: [embed],
                    components: [buttonsRow(currentPage)],
                });

                const filter = i => i.user.id === interaction.user.id;
                const collector = interaction.channel.createMessageComponentCollector({ filter, time: 60000 });

                collector.on('collect', async i => {
                    if (i.customId === 'previous_page' && currentPage > 0) {
                        currentPage--;
                    } else if (i.customId === 'next_page' && currentPage < totalPages - 1) {
                        currentPage++;
                    } else {
                        return i.deferUpdate();
                    }

                    await i.deferUpdate();
                    const updatedEmbed = await generateEmbed(currentPage);
                    await i.editReply({
                        embeds: [updatedEmbed],
                        components: [buttonsRow(currentPage)],
                    });
                });

                collector.on('end', async () => {
                    await interaction.editReply({
                        components: [
                            new ActionRowBuilder().addComponents(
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
                            ),
                        ],
                    });
                });
            }
        } else if (command === "claims") {

            const data = client.db('ticket', interaction.guildId);

            if (!data.StaffClaim || Object.keys(data.StaffClaim).length === 0) {
                return interaction.editReply({ content: "Aucun ticket n'a encore été claim." });
            }

            const entries = Object.entries(data.StaffClaim)
                .sort(([, a], [, b]) => (b.claims || b) - (a.claims || a));

            const leaderboard = await Promise.all(
                entries.map(async ([id, staffData], index) => {
                    const user = await client.users.fetch(id).catch(() => null);
                    const username = user ? user.username : (staffData.username || "Utilisateur inconnu");
                    const claimCount = staffData.claims || staffData; // Support ancien et nouveau format
                    return `**${index + 1}.** ${username} (<@${id}> | ` + "`" + id + "`" + `) **- ${claimCount} tickets**`;
                }));

            const embed = new EmbedBuilder()
                .setTitle("🏆 Leaderboard des tickets gérer")
                .setDescription(leaderboard.join("\n"))
                .setColor(client.color)
                .setFooter({ text: "Classement basé sur les tickets gérer." })
                .setTimestamp();

            await interaction.editReply({ embeds: [embed] });

        } else if (command === "bans") {

            const data = client.db('guild', interaction.guildId);

            if (!data?.Sanctions?.BansCount || Object.keys(data.Sanctions.BansCount).length === 0) {
                return interaction.editReply({ content: "Aucun membre n'a encore été banni." });
            }

            const entries = Object.entries(data.Sanctions.BansCount)
               .sort(([, a], [, b]) => b - a);

            const leaderboard = await Promise.all(
                entries.map(async ([id, count], index) => {
                    const user = await client.users.fetch(id).catch(() => null);
                    const username = user? user.username : "Utilisateur inconnu";
                    return `**${index + 1}.** ${username} (<@${id}> | ` + "`" + id + "`" + `) **- ${count} bans**`;
                })
            )
            const embed = new EmbedBuilder()
               .setTitle("🏆 Leaderboard des bans")
               .setDescription(leaderboard.join("\n"))
               .setColor(client.color)
               .setFooter({ text: "Classement basé sur les bans." })
               .setTimestamp();

            await interaction.editReply({ embeds: [embed] });
        }
    }
};
