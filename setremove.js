const { ApplicationCommandType, PermissionsBitField, ApplicationCommandOptionType, EmbedBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

module.exports = {
    name: 'setremove',
    description: "Supprimer un utilisateur ou un rôle dans un ticket.",
    category: "Configuration",
    ownerOnly: false,
    blacklist: false,
    disable: false,
    cooldown: 3000,
    type: ApplicationCommandType.ChatInput,
    default_member_permissions: [PermissionsBitField.Flags.Administrator],
    default_permissions: [PermissionsBitField.Flags.EmbedLinks, PermissionsBitField.Flags.SendMessages],
    options: [
        {
            name: 'user',
            description: 'Sélectionnez un utilisateur pour vérifier ses permissions.',
            type: ApplicationCommandOptionType.User,
            required: false,
        },
        {
            name: 'role',
            description: 'Sélectionnez un rôle pour vérifier ses permissions.',
            type: ApplicationCommandOptionType.Role,
            required: false,
        },
    ],

    run: async (client, interaction) => {
        const user = interaction.options.getUser('user');
        const role = interaction.options.getRole('role');

        const data = client.db('ticket', interaction.guildId);

        const allowedRoles = Object.values(data.RoleStaff);
        const hasRole = interaction.member.roles.cache.some(role => allowedRoles.includes(role.id));

        if (!hasRole) {
            return interaction.reply({
                embeds: [
                    new EmbedBuilder()
                        .setAuthor({ name: `Erreur de permissions`, url: client.config.support })
                        .setColor(client.color)
                        .setDescription(
                            `${client.config.emoji.no} Vous devez avoir l'un des rôles suivants pour utiliser cette commande :\n${allowedRoles
                                .map(id => `<@&${id}>`)
                                .join(', ')}`
                        )
                        .setThumbnail(interaction.guild.iconURL({ dynamic: true, size: 4096, format: 'png' })),
                ],
            });
        }

        const channel = interaction.guild.channels.cache.get(interaction.channelId);
        if (!Object.values(data.TicketChannel).some(ticket => ticket.ChannelID === interaction.channelId)) {
            const EmbedNotTicket = new EmbedBuilder()
                .setAuthor({ name: "Erreur de salon", iconURL: client.config.LogoServer })
                .setColor(client.color)
                .setDescription(`${client.config.emoji.no} Ce salon n'est pas un ticket.`)
                .setThumbnail(client.user.displayAvatarURL({ size: 4096, dynamic: true }))
                .setFooter({ text: client.config.footer.server, iconURL: client.config.footer.logo });
            return interaction.reply({ embeds: [EmbedNotTicket] });

        }

        if (!channel) {
            const EmbedErrorChannel = new EmbedBuilder()
                .setAuthor({ name: "Erreur d'ajout de permissions", iconURL: client.config.LogoServer })
                .setColor(client.color)
                .setDescription(`${client.config.emoji.no} Impossible de trouver le salon.`)
                .setThumbnail(client.user.displayAvatarURL({ size: 4096, dynamic: true }))
                .setFooter({ text: client.config.footer.server, iconURL: client.config.footer.logo });
            return interaction.reply({ embeds: [EmbedErrorChannel] });
        }

        if (user) {
            const member = interaction.guild.members.cache.get(user.id);
            if (!member) {
                const EmbedErrorMember = new EmbedBuilder()
                    .setAuthor({ name: "Erreur de suppression de permissionss", iconURL: client.config.LogoServer })
                    .setColor(client.color)
                    .setDescription(`${client.config.emoji.no} Impossible de trouver cet utilisateur.`)
                    .setThumbnail(client.user.displayAvatarURL({ size: 4096, dynamic: true }))
                    .setFooter({ text: client.config.footer.server, iconURL: client.config.footer.logo });
                return interaction.reply({ embeds: [EmbedErrorMember] });
            }

            if (member.id === interaction.guild.ownerId) {
                const EmbedErrorOwner = new EmbedBuilder()
                    .setAuthor({ name: "Erreur de suppression de permissions", iconURL: client.config.LogoServer })
                    .setColor(client.color)
                    .setDescription(`${client.config.emoji.no} Vous ne pouvez pas supprimer la permission de voir ce salon au propriétaire du serveur.`)
                    .setThumbnail(client.user.displayAvatarURL({ size: 4096, dynamic: true }))
                    .setFooter({ text: client.config.footer.server, iconURL: client.config.footer.logo });
                return interaction.reply({ embeds: [EmbedErrorOwner] });
            }

            if (member.id === interaction.guild.members.me.id) {
                const EmbedErrorBot = new EmbedBuilder()
                    .setAuthor({ name: "Erreur de suppression de permissions", iconURL: client.config.LogoServer })
                    .setColor(client.color)
                    .setDescription(`${client.config.emoji.no} Vous ne pouvez pas donner la permission de voir ce salon au bot.`)
                    .setThumbnail(client.user.displayAvatarURL({ size: 4096, dynamic: true }))
                    .setFooter({ text: client.config.footer.server, iconURL: client.config.footer.logo });
                return interaction.reply({ embeds: [EmbedErrorBot] });
            }

            if (member.id === interaction.user.id) {
                const EmbedErrorUser = new EmbedBuilder()
                    .setAuthor({ name: "Erreur de suppression de permissions", iconURL: client.config.LogoServer })
                    .setColor(client.color)
                    .setDescription(`${client.config.emoji.no} Vous ne pouvez pas vous supprimer la permission de voir ce salon`)
                    .setThumbnail(interaction.user.displayAvatarURL({ size: 4096, dynamic: true }))
                    .setFooter({ text: client.config.footer.server, iconURL: client.config.footer.logo });
                return interaction.reply({ embeds: [EmbedErrorUser] });
            }

            const permissions = channel.permissionsFor(member);
            if (!permissions?.has(PermissionsBitField.Flags.ViewChannel)) {
                const EmbedErrorUser = new EmbedBuilder()
                    .setAuthor({ name: "Erreur de suppression de permissions", iconURL: client.config.LogoServer })
                    .setColor(client.color)
                    .setDescription(`${client.config.emoji.no} ${user} - \`\`${user.globalName ? user.globalName : user.username}\`\` - \`\`${user.id}\`\`\nCette personne n'a pas la permission de voir ce salon.`)
                    .setThumbnail(user.displayAvatarURL({ size: 4096, dynamic: true }))
                    .setFooter({ text: client.config.footer.server, iconURL: client.config.footer.logo });
                return interaction.reply({ embeds: [EmbedErrorUser] });
            } else {
                await channel.permissionOverwrites.delete(member);

                const EmbedSuccessUser = new EmbedBuilder()
                    .setAuthor({ name: "Supression de permissions", iconURL: client.config.LogoServer })
                    .setColor(client.color)
                    .setDescription(`${client.config.emoji.yes} ${interaction.user} - \`\`${interaction.user.globalName ? interaction.user.globalName : interaction.user.username}\`\` - \`\`${interaction.user.id}\`\`\nA supprimer la permission de voir ce salon a :\n ${user} - \`\`${user.globalName ? user.globalName : user.username}\`\` - \`\`${user.id}\`\`.`)
                    .setThumbnail(user.displayAvatarURL({ size: 4096, dynamic: true }))
                    .setFooter({ text: client.config.footer.server, iconURL: client.config.footer.logo });
                return interaction.reply({ embeds: [EmbedSuccessUser] });
            }
        }

        if (role) {
            const permissions = channel.permissionsFor(role);
            if (!permissions?.has(PermissionsBitField.Flags.ViewChannel)) {
                const EmbedErrorRole = new EmbedBuilder()
                    .setAuthor({ name: "Erreur de suppression de permissions", iconURL: client.config.LogoServer })
                    .setColor(client.color)
                    .setDescription(`${client.config.emoji.no} ${role} - \`\`${role.name}\`\` - \`\`${role.id}\`\`\nCe rôle n'a pas la permission de voir ce salon.`)
                    .setThumbnail(client.user.displayAvatarURL({ size: 4096, dynamic: true }))
                    .setFooter({ text: client.config.footer.server, iconURL: client.config.footer.logo });
                return interaction.reply({ embeds: [EmbedErrorRole] });
            } else {
                await channel.permissionOverwrites.delete(role);
                const EmbedSuccessRole = new EmbedBuilder()
                    .setAuthor({ name: "Supression de permissions", iconURL: client.config.LogoServer })
                    .setColor(client.color)
                    .setDescription(`${client.config.emoji.yes} ${interaction.user} - \`\`${interaction.user.globalName ? interaction.user.globalName : interaction.user.username}\`\` - \`\`${interaction.user.id}\`\`\nA supprimer la permission de voir ce salon au rôle\n${role} - \`\`${role.name}\`\` - \`\`${role.id}\`\`.`)
                    .setThumbnail(client.user.displayAvatarURL({ size: 4096, dynamic: true }))
                    .setFooter({ text: client.config.footer.server, iconURL: client.config.footer.logo });
                return interaction.reply({ embeds: [EmbedSuccessRole] });
            }
        }

        const EmbedError = new EmbedBuilder()
            .setAuthor({ name: "Erreurs de commandes", iconURL: client.config.LogoServer })
            .setColor(client.color)
            .setDescription(`${client.config.emoji.no} Aucun utilisateur ou rôle valide fourni.`)
            .setThumbnail(client.user.displayAvatarURL({ size: 4096, dynamic: true }))
            .setFooter({ text: client.config.footer.server, iconURL: client.config.footer.logo });
        return interaction.reply({ embeds: [EmbedError] });
    }
};
