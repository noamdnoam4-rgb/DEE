const { Events, EmbedBuilder } = require('discord.js');
const logger = require('../utils/logger');
const moment = require('moment');
moment.locale('fr');

module.exports = {
    name: Events.GuildMemberAdd,
    once: false,
    start: true,
    async execute(client, member) {
        const guild = member.guild;
        const user = member.user;

        // Détecter quelle invitation a été utilisée
        const usedInvite = await detectUsedInvite(client, guild);

        const dataGuild = client.db('guild', member.guild.id);
        const blacklist = dataGuild?.Sanctions?.Blacklist || {};

        if (blacklist[member.id]) {
            try {
                await member.ban({ reason: `Blacklist automatique par ${client.user.username}` });
                // Membre banni automatiquement
                
                // Envoyer les logs de blacklist automatique
                await sendAutomaticBlacklistLog(client, member, dataGuild);
            } catch (err) {
                return; // Erreur lors du ban automatique
            }
        }


        try {
            const guild = member.guild;
            const channel = guild.channels.cache.get(client.config.config.ChannelTotalMember);
            
            if (!channel) {
                // Salon de comptage des membres introuvable
                return;
            }

            setTimeout(async () => {
                try {
                    const newName = `⚡ Membres : ${guild.memberCount}`;

                    if (channel.name !== newName) {
                        await channel.setName(newName);
                        // Salon mis à jour
                    }
                } catch (err) {
                    if (err.code === 50013) {
                        // Permission insuffisante pour modifier le salon
                    } else {
                        logger.error('CHANNEL_COUNT', 'Erreur lors de la mise à jour du salon', { 
                            error: err.message, 
                            channelId: channel.id 
                        });
                    }
                }
            }, 5000);

        } catch (error) {

        }

        const membersRoleId = client.config.config.RoleMember;
        if (membersRoleId) {
            try {
                const memberRole = member.guild.roles.cache.get(membersRoleId);
                if (!memberRole) {
                    logger.warn('MEMBER_ROLE', 'Rôle membre introuvable', { roleId: membersRoleId });
                    return;
                }

                // Vérifier les permissions du bot
                const botMember = member.guild.members.cache.get(client.user.id);
                if (!botMember.permissions.has('ManageRoles')) {
                    logger.error('MEMBER_ROLE', 'Le bot n\'a pas la permission "Manage Roles"', { 
                        userId: member.id,
                        guildId: member.guild.id 
                    });
                    return;
                }

                await member.roles.add(memberRole);
                
            } catch (error) {

            }
        }

        // Envoyer le message de bienvenue avec les informations d'invitation
        await sendWelcomeMessage(client, member, usedInvite);

    },
};

async function sendAutomaticBlacklistLog(client, member, guildData) {
    try {
        if (!guildData?.ChannelLogs?.LogsBlacklist) {
            return;
        }
        
        const logChannel = member.guild.channels.cache.get(guildData.ChannelLogs.LogsBlacklist);
        if (!logChannel) {
            return;
        }
        
        const blacklistInfo = guildData.Sanctions.Blacklist[member.id];
        
        const embed = new EmbedBuilder()
            .setAuthor({ 
                name: `${member.user.tag} a été banni automatiquement (blacklisté)`, 
                iconURL: member.user.displayAvatarURL({ dynamic: true }) 
            })
            .setColor('#8B0000')
            .addFields(
                { name: '👤 Utilisateur banni', value: `<@${member.id}>\n\`${member.user.tag}\``, inline: true },
                { name: '🤖 Action automatique', value: `Par ${client.user.tag}`, inline: true },
                { name: '📝 Raison originale', value: blacklistInfo?.reason || 'Aucune raison fournie', inline: false },
                { name: '🛡️ Blacklisté par', value: blacklistInfo?.moderator || 'Inconnu', inline: true },
                { name: '📅 Date de blacklist', value: blacklistInfo?.date || 'Inconnue', inline: true },
                { name: '🆔 ID Utilisateur', value: `\`${member.id}\``, inline: true }
            )
            .setFooter({ 
                text: `Ban automatique • ${moment().format('DD/MM/YYYY à HH:mm:ss')}`, 
                iconURL: client.user.displayAvatarURL() 
            })
            .setTimestamp();
        
        await logChannel.send({ embeds: [embed] }).catch(error => {
            logger.error('BLACKLIST_LOGS', 'Erreur lors de l\'envoi du log automatique', { error: error.message });
        });
    } catch (error) {
        logger.error('BLACKLIST_LOGS', 'Erreur lors de l\'envoi du log automatique', { error: error.message });
    }
}

// Fonction pour envoyer le message de bienvenue
async function sendWelcomeMessage(client, member, usedInvite = null) {
    try {
        // Utiliser la configuration du fichier config.json
        const welcomeChannelId = client.config.config.ChannelWelcome;
        
        if (!welcomeChannelId) {
            logger.warn('WELCOME_MESSAGE', 'Canal de bienvenue non configuré', { 
                guildId: member.guild.id 
            });
            return;
        }
        
        const welcomeChannel = member.guild.channels.cache.get(welcomeChannelId);
        if (!welcomeChannel) {
            logger.warn('WELCOME_MESSAGE', 'Canal de bienvenue introuvable', { 
                channelId: welcomeChannelId,
                guildId: member.guild.id 
            });
            return;
        }

        // Préparer les champs de base
        const fields = [
            { name: '👤 Utilisateur', value: `<@${member.id}>`, inline: true },
            { name: '📅 Compte créé le', value: moment(member.user.createdAt).format('DD/MM/YYYY à HH:mm'), inline: true },
            { name: '🔢 Membre n°', value: `${member.guild.memberCount}`, inline: true }
        ];

        // Ajouter les informations d'invitation si disponibles
        if (usedInvite && usedInvite.inviter) {
            fields.push(
                { name: '📨 Invité par', value: `<@${usedInvite.inviter.id}>`, inline: true },
                { name: '🔗 Code d\'invitation', value: `\`${usedInvite.code}\``, inline: true },
                { name: '📊 Utilisations', value: `${usedInvite.uses}${usedInvite.maxUses ? `/${usedInvite.maxUses}` : ''}`, inline: true }
            );
        } else {
            fields.push({ name: '📨 Invitation', value: 'Invitation inconnue ou lien de vanité', inline: true });
        }

        fields.push({ name: '🆔 ID', value: member.id, inline: false });

        const welcomeEmbed = new EmbedBuilder()
            .setAuthor({ 
                name: `Bienvenue ${member.user.username} !`, 
                iconURL: member.user.displayAvatarURL({ dynamic: true }) 
            })
            .setDescription(`**Bienvenue sur ${member.guild.name} !**\n\nNous espérons que tu passeras un bon moment parmi nous !`)
            .setColor("#00FF00")
            .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
            .addFields(fields)
            .setFooter({ 
                text: `${member.guild.name}`, 
                iconURL: member.guild.iconURL({ dynamic: true }) 
            })
            .setTimestamp();

        await welcomeChannel.send({ embeds: [welcomeEmbed] });
        
    } catch (error) {
        logger.error('WELCOME_MESSAGE', 'Erreur lors de l\'envoi du message de bienvenue', {
            memberId: member.id,
            guildId: member.guild.id,
            error: error.message
        });
    }
}

// Fonction pour détecter quelle invitation a été utilisée
async function detectUsedInvite(client, guild) {
    try {
        // Vérifier si le cache des invitations existe
        if (!client.inviteCache || !client.inviteCache.has(guild.id)) {
            return null;
        }

        // Récupérer les invitations actuelles du serveur
        const currentInvites = await guild.invites.fetch();
        const cachedInvites = client.inviteCache.get(guild.id);

        let usedInvite = null;

        // Comparer les utilisations actuelles avec le cache
        for (const [code, currentInvite] of currentInvites) {
            const cachedInvite = cachedInvites.get(code);
            
            if (cachedInvite && currentInvite.uses > cachedInvite.uses) {
                // Cette invitation a été utilisée
                usedInvite = {
                    code: currentInvite.code,
                    inviter: currentInvite.inviter,
                    uses: currentInvite.uses,
                    channel: currentInvite.channel,
                    url: currentInvite.url,
                    createdAt: currentInvite.createdAt,
                    expiresAt: currentInvite.expiresAt,
                    maxUses: currentInvite.maxUses,
                    temporary: currentInvite.temporary
                };
                
                // Mettre à jour le cache avec les nouvelles utilisations
                cachedInvites.set(code, {
                    ...cachedInvite,
                    uses: currentInvite.uses
                });
                
                break;
            }
        }

        // Vérifier s'il y a de nouvelles invitations (non présentes dans le cache)
        if (!usedInvite) {
            for (const [code, currentInvite] of currentInvites) {
                if (!cachedInvites.has(code) && currentInvite.uses > 0) {
                    // Nouvelle invitation qui a déjà été utilisée
                    usedInvite = {
                        code: currentInvite.code,
                        inviter: currentInvite.inviter,
                        uses: currentInvite.uses,
                        channel: currentInvite.channel,
                        url: currentInvite.url,
                        createdAt: currentInvite.createdAt,
                        expiresAt: currentInvite.expiresAt,
                        maxUses: currentInvite.maxUses,
                        temporary: currentInvite.temporary
                    };

                    // Ajouter au cache
                    cachedInvites.set(code, {
                        uses: currentInvite.uses,
                        inviter: currentInvite.inviter,
                        code: currentInvite.code,
                        url: currentInvite.url,
                        channel: currentInvite.channel,
                        createdAt: currentInvite.createdAt,
                        expiresAt: currentInvite.expiresAt,
                        maxUses: currentInvite.maxUses,
                        temporary: currentInvite.temporary
                    });

                    break;
                }
            }
        }

        // Mettre à jour le cache global
        client.inviteCache.set(guild.id, cachedInvites);

        return usedInvite;

    } catch (error) {
        logger.error('INVITE_DETECTION', 'Erreur lors de la détection de l\'invitation utilisée', {
            guildId: guild.id,
            error: error.message
        });
        return null;
    }
}