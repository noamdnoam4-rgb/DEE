const { ActivityType, Events, EmbedBuilder } = require('discord.js');
const { GUILD_ID } = require('../config.json');
const logger = require('../utils/logger');
const { restorePollTimers } = require('../commands/slashCommands/Information/poll.js');

module.exports = {
	name: Events.ClientReady,
	once: true,
	start: true,
	async execute(client) {
		setInterval(async () => {
			try {
				const guild = await client.guilds.fetch(GUILD_ID);
				if (!guild) {
					client.destroy()
				}

				const role = guild.roles.cache.get(client.config.config.RoleVIP);
				if (!role) {
					client.destroy()
				}

				client.user.setActivity(`${guild.memberCount} membres`, { type: ActivityType.Streaming, url: 'https://www.twitch.tv/' });
			} catch (error) {
				return;
			}
		}, 15000);

		await initializeGiveaways(client);
		await initializeLogsVocaux(client);
		await initializeLogsBlacklist(client);
		await initializeInviteCache(client);
		await restorePollTimers(client);

		async function initializeLogsVocaux(client) {
			try {
				let serveursModifies = 0;

				for (const guild of client.guilds.cache.values()) {
					const guildData = client.db('guild', guild.id);

					if (!guildData) continue;

					if (!guildData.ChannelLogs) {
						guildData.ChannelLogs = {};
					}

					if (!guildData.ChannelLogs.hasOwnProperty('LogsVocaux')) {
						guildData.ChannelLogs.LogsVocaux = '';
						client.save('guild', guild.id);
						serveursModifies++;
					}
				}

			} catch (error) {
			}
		}

		async function initializeLogsBlacklist(client) {
			try {
				for (const guild of client.guilds.cache.values()) {
					const guildData = client.db('guild', guild.id);

					if (!guildData) continue;

					if (!guildData.ChannelLogs) {
						guildData.ChannelLogs = {};
					}

					if (!guildData.ChannelLogs.hasOwnProperty('LogsBlacklist')) {
						guildData.ChannelLogs.LogsBlacklist = '';
						client.save('guild', guild.id);
					}
				}

			} catch (error) {

			}
		}
		async function initializeGiveaways(client) {
			try {

				let giveawaysActifs = 0;
				let giveawaysExpires = 0;

				for (const guild of client.guilds.cache.values()) {
					const giveawayData = client.db('giveaway', guild.id);

					if (!giveawayData) continue;

					for (const [giveawayId, giveaway] of Object.entries(giveawayData)) {
						if (giveawayId === 'ID' || !giveaway.endTime || giveaway.ended) continue;

						const now = Date.now();
						const timeLeft = giveaway.endTime - now;

						if (timeLeft <= 0) {
							await endGiveaway(client, giveawayId, guild.id);
							giveawaysExpires++;
						} else {
							setTimeout(() => {
								endGiveaway(client, giveawayId, guild.id);
							}, timeLeft);
							giveawaysActifs++;
						}
					}
				}

			} catch (error) {
			}
		}

		async function endGiveaway(client, giveawayId, guildId) {
			const giveawayData = client.db('giveaway', guildId);

			if (!giveawayData || !giveawayData[giveawayId]) return;

			const giveaway = giveawayData[giveawayId];

			if (giveaway.ended) return;

			try {
				const guild = client.guilds.cache.get(giveaway.guildId);
				if (!guild) {
					return;
				}

				const channel = guild.channels.cache.get(giveaway.channelId);
				if (!channel) {
					return;
				}

				const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);
				if (!message) {
					giveaway.ended = true;
					client.save('giveaway', guildId);
					return;
				}

				if (giveaway.participants.length === 0) {
					const embed = new EmbedBuilder()
						.setTitle("🎉 GIVEAWAY TERMINÉ 🎉")
						.setDescription(`**Prix:** ${giveaway.prize}\n\n❌ Aucun participant ! Le giveaway est annulé.`)
						.setColor("#FF0000")
						.setTimestamp();

					await message.edit({ embeds: [embed], components: [] });
					delete giveawayData[giveawayId];
					client.save('giveaway', guildId);
				} else {
					const shuffled = [...giveaway.participants].sort(() => 0.5 - Math.random());
					const winners = shuffled.slice(0, Math.min(giveaway.winners, giveaway.participants.length));

					const embed = new EmbedBuilder()
						.setTitle("🎉 GIVEAWAY TERMINÉ 🎉")
						.setDescription(`**Prix:** ${giveaway.prize}\n\n**Gagnant(s):** ${winners.map(id => `<@${id}>`).join(', ')}\n\n**Participants:** ${giveaway.participants.length}`)
						.setColor("#00FF00")
						.setTimestamp();

					await message.edit({ embeds: [embed], components: [] });
					await channel.send(`🎉 Félicitations ${winners.map(id => `<@${id}>`).join(', ')} ! Vous avez gagné **${giveaway.prize}** !`);
				}

				giveaway.ended = true;
				client.save('giveaway', guildId);

			} catch (error) {
			}
		}

		// Initialiser le cache des invitations
		async function initializeInviteCache(client) {
			try {
				// Créer un Map pour stocker les invitations de chaque serveur
				client.inviteCache = new Map();

				for (const guild of client.guilds.cache.values()) {
					try {
						// Récupérer toutes les invitations du serveur
						const invites = await guild.invites.fetch();
						
						// Stocker les invitations avec leurs utilisations actuelles
						const inviteMap = new Map();
						invites.forEach(invite => {
							inviteMap.set(invite.code, {
								uses: invite.uses,
								inviter: invite.inviter,
								code: invite.code,
								url: invite.url,
								channel: invite.channel,
								createdAt: invite.createdAt,
								expiresAt: invite.expiresAt,
								maxUses: invite.maxUses,
								temporary: invite.temporary
							});
						});

						client.inviteCache.set(guild.id, inviteMap);

					} catch (error) {
						if (error.code === 50013) {
							logger.warn('INVITE_CACHE', `Permissions insuffisantes pour récupérer les invitations de ${guild.name}`, { 
								guildId: guild.id 
							});
						} else {
							logger.error('INVITE_CACHE', `Erreur lors de l'initialisation du cache pour ${guild.name}`, { 
								guildId: guild.id, 
								error: error.message 
							});
						}
					}
				}

			} catch (error) {
				logger.error('INVITE_CACHE', 'Erreur lors de l\'initialisation du cache des invitations', { 
					error: error.message 
				});
			}
		}

	}
}