const { Client, ApplicationCommandType, ApplicationCommandOptionType, EmbedBuilder, PermissionsBitField, InteractionContextType, ChannelType, MessageFlags } = require('discord.js');
module.exports = {
    name: 'panel_ticket',
    description: "Configurer le panel des tickets.",
    category: "Configuration",
    ownerOnly: false,
    blacklist: false,
    disable: false,
    cooldown: 3000,
    type: ApplicationCommandType.ChatInput,
    default_member_permissions: [PermissionsBitField.Flags.Administrator],
    default_permissions: [PermissionsBitField.Flags.EmbedLinks, PermissionsBitField.Flags.SendMessages],
    contexts: [InteractionContextType.Guild],
    options: [
        {
            name: 'configure',
            description: 'Configurer le salon des tickets.',
            type: 1,
            options: [
                {
                    name: 'channel',
                    description: 'Ou voulez-vous envoyer le message des créations de tickets ?',
                    type: ApplicationCommandOptionType.Channel,
                    required: true
                },
                {
                    name: 'category',
                    description: 'Quelle category voulez-vous utiliser ?',
                    type: ApplicationCommandOptionType.Channel,
                    required: true
                },
                {
                    name: 'titre',
                    description: 'Quel titre souhaitez-vous donnez à l\'embed ?',
                    type: ApplicationCommandOptionType.String,
                    required: true
                },
                {
                    name: 'description',
                    description: 'Quel description souhaitez-vous donnez à l\'embed ?',
                    type: ApplicationCommandOptionType.String,
                    required: true
                },
                {
                    name: 'logs',
                    description: 'Dans quel salon les logs des ticket doivent s\'envoyer ?',
                    type: ApplicationCommandOptionType.Channel,
                    required: true
                },
            ],
        },
        {
            name: 'envoyer',
            description: 'Envoyer le panel des tickets.',
            type: 1,
            options: [
                {
                    name: 'channel',
                    description: 'Ou voulez-vous envoyer le message des créations de tickets ?',
                    type: ApplicationCommandOptionType.Channel,
                    required: true
                },
            ],
        },
        {
            name: 'edit',
            description: 'Modifier le panel des tickets.',
            type: 1,
        },
        {
            name: 'add_role',
            description: 'Configurer les rôles qui pourrais claim, supprimer et voir les tickets.',
            type: 1,
            options: [
                {
                    name: 'role',
                    description: 'Quel rôle pourrais voir, supprimer, claim les tickets ?',
                    type: ApplicationCommandOptionType.Role,
                    required: true
                },
            ],
        },
        {
            name: 'view_role',
            description: 'Voir parmis une liste les rôles qui peuvent claim, supprimer et voir les tickets.',
            type: 1,
        },
        {
            name: 'delete_role',
            description: 'Supprimer le rôles qui pouvais claim, supprimer et voir les tickets.',
            type: 1,
            options: [
                {
                    name: 'role',
                    description: 'Quel rôle voulez-vous supprimer il ne pourrais plus voir, supprimer, claim les tickets ?',
                    type: ApplicationCommandOptionType.Role,
                    required: true
                },
            ],
        },
        {
            name: 'delete_all_role',
            description: 'Supprimer tous les rôles qui pouvais claim, supprimer et voir les tickets.',
            type: 1,
        },
    ],
    /**
     * @param {Client} client
     * @param {ChatInputCommandInteraction} interaction
     */
    run: async (client, interaction) => {

        const data = client.db('ticket', interaction.guildId);
        const dataGuild = client.db('guild', interaction.guildId);
        const command = interaction.options.getSubcommand()

        if (command === "configure") {
            delete require.cache[require.resolve('../../../components/button')];
            await require('../../../components/button')(client.addButton);

            if (interaction.options.get('channel')?.channel) {
                try {
                    const channel = interaction.options?.getChannel('channel')
                    const category = interaction.options?.getChannel('category')
                    const titre = interaction.options?.getString('titre');
                    const description = interaction.options?.getString('description')
                    const logs = interaction.options?.getChannel('logs')

                    if (channel.type !== ChannelType.GuildText) {
                        return interaction.reply({ content: `${client.config.emoji.no} Ce salon n'est pas un salon textuel !`, flags: MessageFlags.Ephemeral });
                    }

                    if (category.type !== ChannelType.GuildCategory) {
                        return interaction.reply({ content: `${client.config.emoji.no} Ce salon n'est pas une category !`, flags: MessageFlags.Ephemeral });
                    }

                    if (logs.type !== ChannelType.GuildText) {
                        return interaction.reply({ content: `${client.config.emoji.no} Ce salon n'est pas un salon textuel !`, flags: MessageFlags.Ephemeral });
                    }

                    data.TitreEmbedPanel = titre
                    data.DescriptionEmbedPanel = description
                    data.TicketNumero = 0
                    data.PanelChannelID = channel.id
                    data.CategoryChannel = category.id
                    dataGuild.ChannelLogs['LogsTicket'] = logs.id
                    client.save('guild', interaction.guildId);
                    client.save('ticket', interaction.guildId);

                    const embed_configue = new EmbedBuilder()
                        .setAuthor({ name: data.TitreEmbedPanel, iconURL: client.config.footer.icon_url })
                        .setDescription(data.DescriptionEmbedPanel)
                        .setThumbnail(client.user.displayAvatarURL({ dynamic: true }))
                        .setColor(client.color)
                        .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                        .setTimestamp();

                    interaction.reply({ content: `${client.config.emoji.yes} Mise en place du panel des tickets. <#${channel.id}>` });
                    return await interaction.guild.channels.cache.get(channel?.id)?.send({ content: null, embeds: [embed_configue], components: [client.addButton.create_ticket] }).then(async (msg) => {
                        data.PanelMessageID = msg.id
                        client.save('ticket', interaction.guildId);
                    })

                } catch {
                    console.error();
                    return interaction.reply({ content: `${client.config.emoji.no} Désolé, je n'ai pas réussi à configurer le panel des tickets.`, flags: MessageFlags.Ephemeral });
                }
            }
        } else if (command === "envoyer") {

            delete require.cache[require.resolve('../../../components/button')];
            await require('../../../components/button')(client.addButton);

            try {
                const channel = interaction.options?.getChannel('channel')
                const embed2 = new EmbedBuilder()
                    .setAuthor({ name: data.TitreEmbedPanel, iconURL: client.config.footer.icon_url })
                    .setDescription(data.DescriptionEmbedPanel)
                    .setThumbnail(client.user.displayAvatarURL({ dynamic: true }))
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                    .setTimestamp();

                await interaction.guild.channels.cache.get(channel?.id)?.send({ content: null, embeds: [embed2], components: [client.addButton.create_ticket] }).then(async (msg) => {
                    data.PanelMessageID = msg.id
                    data.PanelChannelID = channel.id
                    client.save('ticket', interaction.guildId);
                })
                return interaction.reply({ content: `${client.config.emoji.yes} J'ai envoyer le panel des ticket dans <#${channel.id}> !` });
            } catch (error) {
                return interaction.reply({ content: `${client.config.emoji.no} Désolé, je n'ai pas réussi à envoyer le panel...`, flags: MessageFlags.Ephemeral });
            }
        } else if (command === "edit") {

            delete require.cache[require.resolve('../../../components/button')];
            await require('../../../components/button')(client.addButton);

            try {

                const msgID = await interaction.guild.channels.cache.get(data.PanelChannelID).messages.fetch(data.PanelMessageID);

                const embed2 = new EmbedBuilder()
                    .setAuthor({ name: data.TitreEmbedPanel, iconURL: client.config.footer.icon_url })
                    .setDescription(data.DescriptionEmbedPanel)
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
                    .setTimestamp();

                await msgID.edit({ embeds: [embed2], components: [client.addButton.create_ticket] })
                return interaction.reply({ content: `${client.config.emoji.yes} J'ai modifier le panel des ticket !` });

            } catch (error) {
                return interaction.reply({ content: `${client.config.emoji.no} Désolé, je n'ai pas réussi à modifier le panel...`, flags: MessageFlags.Ephemeral });
            }
        } else if (command === "add_role") {
            try {
                const role = interaction.options?.getRole('role')

                if (!data.RoleStaff) {
                    data.RoleStaff = {}
                    client.save('ticket', interaction.guildId);
                }

                const existingRoleKey = Object.keys(data.RoleStaff).find(key => data.RoleStaff[key] === role.id);
                if (existingRoleKey) {
                    return interaction.reply({ content: `${client.config.emoji.no} Le rôle \`${role.name}\` est déjà configuré.`, flags: MessageFlags.Ephemeral });
                }

                data.RoleStaff[role.name] = role.id
                client.save('ticket', interaction.guildId);

                return interaction.reply({ content: `${client.config.emoji.yes} Le rôle **${role.name}** (\`${role.id}\`) a été ajouté avec succès à la configuration.` });
            } catch (error) {
                // Erreur lors de l'ajout du rôle
            }
        } else if (command === 'view_role') {
            try {

                if (!data.RoleStaff) {
                    data.RoleStaff = {}
                    client.save('ticket', interaction.guildId);
                }

                if (Object.keys(data.RoleStaff).length === 0) {
                    return interaction.reply({ content: `${client.config.emoji.no} Aucun rôle configuré.`, flags: MessageFlags.Ephemeral });
                }

                const embed = new EmbedBuilder()
                    .setAuthor({ name: interaction.user.tag, iconURL: interaction.user.avatarURL({ dynamic: true }) })
                    .setTitle('Liste des rôles configurés pouvant gérer les tickets.')
                    .setColor(client.color)
                    .setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url });

                for (const [key, roleID] of Object.entries(data.RoleStaff)) {
                    const role = interaction.guild.roles.cache.get(roleID) || { name: 'Rôle inconnu', id: roleID };
                    embed.addFields({
                        name: ` `,
                        value: `<@&${role.id}> | \`${role.id}\``,
                        inline: false,
                    });
                }

                return interaction.reply({ embeds: [embed] });

            } catch (error) {
                console.error(error);
                return interaction.reply({ content: `${client.config.emoji.no} Une erreur est survenue lors de l'affichage des rôles.`, flags: MessageFlags.Ephemeral });
            }
        } else if (command === 'delete_role') {
            try {
                const role = interaction.options?.getRole('role')

                if (!role) {
                    return interaction.reply({ content: `${client.config.emoji.no} Veuillez fournir un rôle valide.`, flags: MessageFlags.Ephemeral });
                }

                const existingRoleKey = Object.keys(data.RoleStaff).find(key => data.RoleStaff[key] === role.id);
                if (!existingRoleKey) {
                    return interaction.reply({ content: `${client.config.emoji.no} Le rôle \`${role.name}\` n'est pas configuré.`, flags: MessageFlags.Ephemeral });
                }

                delete data.RoleStaff[existingRoleKey];
                client.save('ticket', interaction.guildId);

                return interaction.reply({ content: `${client.config.emoji.yes} Le rôle **${role.name}** (\`${role.id}\`) a été supprimé de la configuration.` });

            } catch (error) {
                // Erreur lors de la suppression du rôle
            }
        } else if (command === 'delete_all_role') {
            try {

                if (!data.RoleStaff) {
                    data.RoleStaff = {}
                    client.save('ticket', `${interaction.guild.id}.json`)
                }

                if (Object.keys(data.RoleStaff).length === 0) {
                    return interaction.reply({ content: `${client.config.emoji.no} Aucun rôle configuré.`, flags: MessageFlags.Ephemeral });
                }

                data.RoleStaff = {};
                client.save('ticket', interaction.guildId);
                return interaction.reply({ content: `${client.config.emoji.yes} Tous les rôles ont été supprimés de la configuration.` });
            } catch (error) {
                // Erreur lors de la suppression de tous les rôles
            }
        }
    }
}
