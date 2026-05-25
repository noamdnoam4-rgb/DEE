const { Events, EmbedBuilder } = require('discord.js');
const moment = require('moment');
moment.locale('fr');

// Système de protection contre le rate limiting
const logCooldowns = new Map(); // Map<guildId, Map<userId, timestamp>>
const pendingLogs = new Map(); // Map<guildId, Array<logData>>
const COOLDOWN_TIME = 3000; // 3 secondes entre les logs par utilisateur
const BATCH_DELAY = 2000; // 2 secondes pour regrouper les logs
const MAX_LOGS_PER_BATCH = 5; // Maximum 5 logs par batch

module.exports = {
    name: Events.VoiceStateUpdate,
    once: false,
    start: true,
    async execute(client, oldState, newState) {
        try {
            const data = client.db('guild', newState.guild.id);
            
            // Vérifier si les logs vocaux sont configurés
            if (!data?.ChannelLogs?.LogsVocaux) {
                return; // Pas de salon de logs configuré
            }

            const logChannel = newState.guild.channels.cache.get(data.ChannelLogs.LogsVocaux);
            if (!logChannel) {
                return; // Salon de logs introuvable
            }

            const member = newState.member || oldState.member;
            if (!member || member.user.bot) return; // Ignorer les bots

            const guildId = newState.guild.id;
            const userId = member.id;
            const now = Date.now();

            // Vérifier le cooldown par utilisateur
            if (!logCooldowns.has(guildId)) {
                logCooldowns.set(guildId, new Map());
            }
            
            const userCooldowns = logCooldowns.get(guildId);
            const lastLog = userCooldowns.get(userId) || 0;
            
            if (now - lastLog < COOLDOWN_TIME) {
                console.log(`[VOICE LOGS] Cooldown actif pour ${member.user.tag} (${COOLDOWN_TIME - (now - lastLog)}ms restantes)`);
                return; // Utilisateur en cooldown
            }

            const oldChannel = oldState.channel;
            const newChannel = newState.channel;

            let logData = null;

            // Membre rejoint un salon vocal
            if (!oldChannel && newChannel) {
                logData = {
                    type: 'join',
                    member: member,
                    channel: newChannel,
                    timestamp: now
                };
            }
            // Membre quitte un salon vocal
            else if (oldChannel && !newChannel) {
                logData = {
                    type: 'leave',
                    member: member,
                    channel: oldChannel,
                    timestamp: now
                };
            }
            // Membre change de salon vocal
            else if (oldChannel && newChannel && oldChannel.id !== newChannel.id) {
                logData = {
                    type: 'move',
                    member: member,
                    oldChannel: oldChannel,
                    newChannel: newChannel,
                    timestamp: now
                };
            }

            // Ajouter le log au système de batch si valide
            if (logData) {
                userCooldowns.set(userId, now);
                addToBatch(guildId, logData, logChannel, client);
            }

        } catch (error) {
            console.error('Erreur dans voiceStateUpdate:', error);
        }
    }
};

// Fonction pour ajouter un log au batch
function addToBatch(guildId, logData, logChannel, client) {
    if (!pendingLogs.has(guildId)) {
        pendingLogs.set(guildId, []);
    }
    
    const guildLogs = pendingLogs.get(guildId);
    guildLogs.push(logData);
    
    // Si on atteint la limite ou si c'est le premier log du batch, programmer l'envoi
    if (guildLogs.length === 1) {
        setTimeout(() => processBatch(guildId, logChannel, client), BATCH_DELAY);
    } else if (guildLogs.length >= MAX_LOGS_PER_BATCH) {
        processBatch(guildId, logChannel, client);
    }
}

// Fonction pour traiter et envoyer un batch de logs
async function processBatch(guildId, logChannel, client) {
    const guildLogs = pendingLogs.get(guildId);
    if (!guildLogs || guildLogs.length === 0) return;
    
    // Vider le batch
    pendingLogs.set(guildId, []);
    
    try {
        if (guildLogs.length === 1) {
            // Un seul log, envoyer un embed normal
            const embed = createLogEmbed(guildLogs[0], client);
            await logChannel.send({ embeds: [embed] });
        } else {
            // Plusieurs logs, créer un embed groupé
            const embed = createBatchEmbed(guildLogs, client);
            await logChannel.send({ embeds: [embed] });
        }
        
        console.log(`[VOICE LOGS] Envoyé ${guildLogs.length} log(s) pour le serveur ${guildId}`);
    } catch (error) {
        console.error('[VOICE LOGS] Erreur lors de l\'envoi du batch:', error);
    }
}

function createLogEmbed(logData, client) {
    const { type, member, channel, oldChannel, newChannel, timestamp } = logData;
    const moment = require('moment');
    
    let embed = new EmbedBuilder()
        .setAuthor({ 
            name: `${member.user.globalName || member.user.username}`, 
            iconURL: member.user.displayAvatarURL({ dynamic: true, size: 256 }) 
        })
        .setTimestamp(timestamp)
        .setFooter({ 
            text: `Logs Vocaux • ${moment(timestamp).format('DD/MM/YYYY à HH:mm:ss')}`, 
            iconURL: client.user.displayAvatarURL({ size: 64 }) 
        })
        .setThumbnail(member.user.displayAvatarURL({ dynamic: true, size: 128 }));
    
    switch (type) {
        case 'join':
            embed.setColor('#2ECC71') // Vert moderne
                .setTitle('🎤 Connexion Vocale')
                .setDescription(`**${member.user.globalName || member.user.username}** a rejoint un salon vocal`)
                .addFields(
                    { 
                        name: '📍 Salon rejoint', 
                        value: `\`🔊\` <#${channel.id}>\n\`👥\` ${channel.members.size} membre(s)`, 
                        inline: false 
                    },
                    { 
                        name: '⏰ Heure', 
                        value: `<t:${Math.floor(timestamp / 1000)}:T>`, 
                        inline: true 
                    },
                    { 
                        name: '🆔 ID Utilisateur', 
                        value: `\`${member.id}\``, 
                        inline: true 
                    }
                );
            break;
        case 'leave':
            embed.setColor('#E74C3C') // Rouge moderne
                .setTitle('🔇 Déconnexion Vocale')
                .setDescription(`**${member.user.globalName || member.user.username}** a quitté un salon vocal`)
                .addFields(
                    { 
                        name: '📍 Salon quitté', 
                        value: `\`🔇\` <#${channel.id}>\n\`👥\` ${channel.members.size} membre(s) restant(s)`, 
                        inline: false 
                    },
                    { 
                        name: '⏰ Heure', 
                        value: `<t:${Math.floor(timestamp / 1000)}:T>`, 
                        inline: true 
                    },
                    { 
                        name: '🆔 ID Utilisateur', 
                        value: `\`${member.id}\``, 
                        inline: true 
                    }
                );
            break;
        case 'move':
            embed.setColor('#F39C12') // Orange moderne
                .setTitle('🔄 Changement de Salon')
                .setDescription(`**${member.user.globalName || member.user.username}** a changé de salon vocal`)
                .addFields(
                    { 
                        name: '📤 Salon quitté', 
                        value: `\`🔇\` <#${oldChannel.id}>\n\`👥\` ${oldChannel.members.size} membre(s)`, 
                        inline: true 
                    },
                    { 
                        name: '📥 Salon rejoint', 
                        value: `\`🔊\` <#${newChannel.id}>\n\`👥\` ${newChannel.members.size} membre(s)`, 
                        inline: true 
                    },
                    { 
                        name: '⏰ Heure', 
                        value: `<t:${Math.floor(timestamp / 1000)}:T>`, 
                        inline: true 
                    },
                    { 
                        name: '🆔 ID Utilisateur', 
                        value: `\`${member.id}\``, 
                        inline: true 
                    },
                    { 
                        name: '🔄 Transition', 
                        value: `<#${oldChannel.id}> ➜ <#${newChannel.id}>`, 
                        inline: false 
                    }
                );
            break;
    }
    
    return embed;
}

function createBatchEmbed(logs, client) {
    const moment = require('moment');
    
    // Compter les types d'événements
    const joinCount = logs.filter(log => log.type === 'join').length;
    const leaveCount = logs.filter(log => log.type === 'leave').length;
    const moveCount = logs.filter(log => log.type === 'move').length;
    
    const embed = new EmbedBuilder()
        .setColor('#9B59B6') // Violet moderne pour les logs groupés
        .setTitle('📊 Résumé d\'Activité Vocale')
        .setTimestamp()
        .setFooter({ 
            text: `Logs Vocaux Groupés • ${moment().format('DD/MM/YYYY à HH:mm:ss')}`, 
            iconURL: client.user.displayAvatarURL({ size: 64 }) 
        })
        .addFields(
            {
                name: '📈 Statistiques',
                value: `\`🎤\` **${joinCount}** connexions\n\`🔇\` **${leaveCount}** déconnexions\n\`🔄\` **${moveCount}** changements`,
                inline: true
            },
            {
                name: '📊 Total',
                value: `**${logs.length}** événements\nen **${Math.round((Date.now() - logs[0].timestamp) / 1000)}** secondes`,
                inline: true
            },
            {
                name: '⏰ Période',
                value: `<t:${Math.floor(logs[0].timestamp / 1000)}:T> - <t:${Math.floor(logs[logs.length - 1].timestamp / 1000)}:T>`,
                inline: false
            }
        );
    
    let description = '```diff\n';
    for (let index = 0; index < Math.min(logs.length, 15); index++) { // Limiter à 15 événements
        const log = logs[index];
        const { type, member, channel, oldChannel, newChannel } = log;
        const time = moment(log.timestamp).format('HH:mm:ss');
        const username = member.user.globalName || member.user.username;
        
        switch (type) {
            case 'join':
                description += `+ ${time} | ${username} → #${channel.name}\n`;
                break;
            case 'leave':
                description += `- ${time} | ${username} ← #${channel.name}\n`;
                break;
            case 'move':
                description += `~ ${time} | ${username} : #${oldChannel.name} → #${newChannel.name}\n`;
                break;
        }
        
        // Limiter la longueur de la description
        if (description.length > 3000) {
            description += `\n... et ${logs.length - index - 1} autres événements\n`;
            break;
        }
    }
    
    if (logs.length > 15) {
        description += `\n... et ${logs.length - 15} autres événements\n`;
    }
    
    description += '```';
    embed.setDescription(description);
    
    return embed;
}

// Nettoyage automatique des cooldowns (toutes les 10 minutes)
setInterval(() => {
    const now = Date.now();
    const cleanupThreshold = 10 * 60 * 1000; // 10 minutes
    
    logCooldowns.forEach((userCooldowns, guildId) => {
        const usersToDelete = [];
        
        userCooldowns.forEach((lastLog, userId) => {
            if (now - lastLog > cleanupThreshold) {
                usersToDelete.push(userId);
            }
        });
        
        usersToDelete.forEach(userId => userCooldowns.delete(userId));
        
        // Supprimer la Map du serveur si elle est vide
        if (userCooldowns.size === 0) {
            logCooldowns.delete(guildId);
        }
    });
    
    console.log(`[VOICE LOGS] Nettoyage des cooldowns effectué. Serveurs actifs: ${logCooldowns.size}`);
}, 10 * 60 * 1000); // Toutes les 10 minutes