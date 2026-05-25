const { Events, EmbedBuilder, Collection, PermissionsBitField, ChannelType } = require('discord.js')
const ms = require('ms');
const cooldown = new Collection();

module.exports = {
    name: Events.MessageCreate,
    once: false, // L'événement `interactionCreate` peut être déclenché plusieurs fois
    start: true,
    async execute(client, message) {
        if (message.author.bot) return;
        if (message.channel.type !== ChannelType.GuildText && message.channel.type !== ChannelType.PublicThread && message.channel.type !== ChannelType.PrivateThread && message.channel.type !== ChannelType.GuildAnnouncement && message.channel.type !== ChannelType.GuildVoice) return;


        const dataGuild = client.db('guild', message.guild.id);
        const dataTicket = client.db('ticket', message.guild.id);

        // Auto-claim système pour les tickets
        if (dataTicket && dataTicket.TicketChannel) {
            const ticket = Object.values(dataTicket.TicketChannel).find(t => t.ChannelID === message.channel.id);
            
            if (ticket && !ticket.ClaimTo) {
                // Vérifier si l'utilisateur est un staff
                const adminRoleIDs = Object.values(dataTicket.RoleStaff || {});
                if (message.member.roles.cache.some(role => adminRoleIDs.includes(role.id))) {
                    // Auto-claim du ticket
                    if (!dataTicket.StaffClaim) {
                        dataTicket.StaffClaim = {};
                    }
                    
                    // Mettre à jour les informations du ticket
                    dataTicket.TicketChannel[ticket.UserID].ClaimTo = message.author.id;
                    dataTicket.TicketChannel[ticket.UserID].ClaimNomStaff = message.author.globalName || message.author.username;
                    dataTicket.TicketChannel[ticket.UserID].ClaimTag = message.author.tag;
                    
                    // Incrémenter le compteur de claims pour ce staff
                    if (!dataTicket.StaffClaim[message.author.id]) {
                        dataTicket.StaffClaim[message.author.id] = {
                            username: message.author.globalName || message.author.username,
                            tag: message.author.tag,
                            claims: 0
                        };
                    }
                    dataTicket.StaffClaim[message.author.id].claims += 1;
                    
                    client.save('ticket', message.guild.id);
                    
                    // Récupérer et modifier l'embed du ticket
                    const channel = message.guild.channels.cache.get(ticket.ChannelID);
                    if (channel) {
                        const msg = await channel.messages.fetch(ticket.MessageID).catch(() => null);
                        if (msg && msg.embeds[0]) {
                            const moment = require('moment');
                            moment.locale('fr');
                            
                            const updatedEmbed = EmbedBuilder.from(msg.embeds[0]).setColor('Green');
                            
                            const claimEmbed = new EmbedBuilder()
                                .setAuthor({ 
                                    name: `🎫 Ticket Réclamé`, 
                                    iconURL: client.config.footer.icon_url 
                                })
                                .setTitle(`🧃・Ticket pris en charge`)
                                .setDescription(`*Ce ticket a été automatiquement réclamé par un membre du staff.*`)
                                .setColor(0x00FF00)
                                .setThumbnail(message.author.displayAvatarURL({ dynamic: true, size: 256 }))
                                .addFields(
                                    {
                                        name: `**Staff responsable**`,
                                        value: `${message.author}`,
                                        inline: true
                                    },
                                    {
                                        name: `**Statut**`,
                                        value: `\`\`\`ansi\n\u001b[32m● En cours de traitement\u001b[0m\`\`\``,
                                        inline: true
                                    },
                                    {
                                        name: `**Heure de prise en charge**`,
                                        value: `<t:${Math.floor(Date.now() / 1000)}:F>`,
                                        inline: false
                                    }
                                )
                                .setFooter({ 
                                    text: `Auto-réclamé le ${moment(message.createdAt).format("DD/MM/YYYY à HH:mm")} • ID: ${message.author.id}`, 
                                    iconURL: client.config.footer.icon_url 
                                })
                                .setTimestamp();
                            
                            // Désactiver le bouton claim
                            const { ActionRowBuilder, ButtonBuilder } = require('discord.js');
                            const components = msg.components.map(row => 
                                new ActionRowBuilder().addComponents(
                                    row.components.map(button => 
                                        ButtonBuilder.from(button).setDisabled(button.customId === 'claim-ticket')
                                    )
                                )
                            );
                            
                            await msg.edit({ embeds: [updatedEmbed], components });
                            await message.channel.send({ embeds: [claimEmbed] });
                        }
                    }
                }
            }
        }

        if (message.content.trim() === `<@${client.user.id}>` || message.content.trim() === `<@!${client.user.id}>`) {
            message.channel.send(`Mon prefix est \`${dataGuild.prefix}\``);
        }

        const permissionsFR = {
            KickMembers: 'Expulser des membres',
            BanMembers: 'Bannir des membres',
            Administrator: 'Administrateur',
            ManageChannels: 'Gérer les salons',
            ManageGuild: 'Gérer le serveur',
            AddReactions: 'Ajouter des réactions',
            ViewAuditLog: 'Voir les journaux d’audit',
            PrioritySpeaker: 'Parler en priorité',
            Stream: 'Vidéo en direct',
            ViewChannel: 'Voir les salons',
            SendMessages: 'Envoyer des messages',
            EmbedLinks: 'Envoyer des liens',
            AttachFiles: 'Joindre des fichiers',
            ReadMessageHistory: 'Lire l’historique des messages',
            MentionEveryone: 'Mentionner @everyone / @here',
            UseExternalEmojis: 'Utiliser des émojis externes',
            ManageMessages: 'Gérer les messages',
            ManageRoles: 'Gérer les rôles',
            ManageWebhooks: 'Gérer les webhooks',
            ManageNicknames: 'Gérer les pseudos',
            ChangeNickname: 'Changer de pseudo',
            UseApplicationCommands: 'Utiliser les commandes d’application',
            ManageThreads: 'Gérer les fils de discussion',
            UsePublicThreads: 'Utiliser les fils publics',
            UsePrivateThreads: 'Utiliser les fils privés',
            SendMessagesInThreads: 'Envoyer des messages dans les fils',
            UseEmbeddedActivities: 'Utiliser les activités intégrées',
            ModerateMembers: 'Modérer les membres',
        };

        if (!message.content.startsWith(dataGuild.prefix)) return;
        const args = message.content.slice(dataGuild.prefix.length).trim().split(/ +/g);
        const cmd = args.shift().toLowerCase();
        if (cmd.length == 0) return;
        let command = client.commands.get(cmd)
        if (!command) command = client.commands.get(client.aliases.get(cmd));

        if (command) {
            message.delete();

            if (command.ownerOnly) {
                const ownerData = client.db('owners', 'owners.json');
                if (!Object.values(ownerData).includes(message.author.id)) {
                    return message.channel.send({ content: client.config.messages["OWNER_ONLY_MESSAGE"] });
                }
            }

            if (command.cooldown) {
                if (cooldown.has(`${command.name}${message.author.id}`)) return message.channel.send({ content: client.config.messages["COOLDOWN_MESSAGE"].replace('<duration>', ms(cooldown.get(`${command.name}${message.author.id}`) - Date.now(), { long: true })) });
                if (command.userPerms || command.botPerms) {

                    const requiredPermsMember = new PermissionsBitField(command.userPerms);

                    if (!message.member.permissions.has(requiredPermsMember)) {
                        const missingPerms = requiredPermsMember.toArray()
                            .map(perm => permissionsFR[perm] || perm) // Traduit ou garde le nom brut si non traduit
                            .join(', ');

                        const perms = new EmbedBuilder()
                            .setDescription(`🚫 ${message.author}, Vous n'avez pas les permissions suivantes pour utiliser cette commande : \`${missingPerms}\``)
                            .setColor(client.color)

                        return message.reply({ embeds: [perms] }).catch(err => message.author?.send({ embeds: [perms] }));
                    }

                    const requiredPermsBot = new PermissionsBitField(command.botPerms);
                    if (!message.guild.members.cache.get(client.user.id).permissions.has(requiredPermsBot)) {
                        const missingPerms = requiredPermsBot.toArray()
                            .map(perm => permissionsFR[perm] || perm) // Traduit ou garde le nom brut si non traduit
                            .join(', ');

                        const perms = new EmbedBuilder()
                            .setDescription(`🚫 ${message.author}, Je n'ai pas les permissions suivantes pour utiliser cette commande : \`${missingPerms}\``)
                            .setColor(client.color)

                        return message.reply({ embeds: [perms] }).catch(err => message.author?.send({ embeds: [perms] }));
                    }
                }

                command.run(client, message, args)
                cooldown.set(`${command.name}${message.author.id}`, Date.now() + command.cooldown)
                setTimeout(() => {
                    cooldown.delete(`${command.name}${message.author.id}`)
                }, command.cooldown);
            } else {
                if (command.userPerms || command.botPerms) {
                    if (!message.member.permissions.has(PermissionsBitField.resolve(command.userPerms || []))) {
                        const userPerms = new EmbedBuilder()
                            .setDescription(`🚫 ${message.author}, Vous n'avais pas \`${command.userPerms}\` les permissions pour utiliser cette commande!`)
                            .setColor('Red')
                        return message.reply({ embeds: [userPerms] })
                    }

                    if (!message.guild.members.cache.get(client.user.id).permissions.has(PermissionsBitField.resolve(command.botPerms || []))) {
                        const botPerms = new EmbedBuilder()
                            .setDescription(`🚫 ${message.author}, Je n'ai pas \`${command.botPerms}\` les permissions pour utiliser cette commande!`)
                            .setColor('Red')
                        return message.reply({ embeds: [botPerms] })
                    }
                }
                command.run(client, message, args)
            }
        }
    }
}
