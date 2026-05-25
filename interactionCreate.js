const { Events, EmbedBuilder, Collection, PermissionsBitField, InteractionType, MessageFlags, ActionRowBuilder, ButtonBuilder, ButtonStyle, StringSelectMenuBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');
const ms = require('ms');
const logger = require('../utils/logger');

// const permissions = require('../permissions.json'); // Fichier JSON contenant les permissions
const moment = require("moment");
moment.locale("fr");

const cooldown = new Collection();

module.exports = {
	name: Events.InteractionCreate,
	once: false, // L'événement `interactionCreate` peut être déclenché plusieurs fois
	start: true,
	async execute(client, interaction) {

		client.db('guild', interaction.guild.id)
		client.db('ticket', interaction.guild.id)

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

		if (interaction.isAutocomplete()) {
			const command = client.slashCommands.get(interaction.commandName);
			if (command && command.autocomplete) {
				try {
					await command.autocomplete(client, interaction);
				} catch (err) {
					// Erreur d'autocomplétion
				}
			}
		}

		if (interaction.type === 2) {
			const slashCommand = client.slashCommands.get(interaction.commandName);
			if (!slashCommand) return;

			try {
				if (slashCommand.disable) {
					return interaction.reply({ content: "Commande désactivée.", flags: MessageFlags.Ephemeral });
				}

				if (slashCommand.default_member_permissions) {
					const requiredPerms = new PermissionsBitField(slashCommand.default_member_permissions);

					if (!interaction.member.permissions.has(requiredPerms)) {
						const missingPerms = requiredPerms.toArray()
							.map(perm => permissionsFR[perm] || perm) // Traduit ou garde le nom brut si non traduit
							.join(', ');

						const perms = new EmbedBuilder()
							.setDescription(`🚫 ${interaction.user}, vous n'avez pas les permissions suivantes pour utiliser cette commande : \`${missingPerms}\``)
							.setColor(client.color);

						return interaction.reply({ embeds: [perms], MessageFlags: MessageFlags.Ephemeral });
					}
				}

				if (slashCommand.default_bot_permissions) {
					const requiredPerms = new PermissionsBitField(slashCommand.default_bot_permissions);

					if (!interaction.guild.members.me.permissions.has(requiredPerms)) {
						const missingPerms = requiredPerms.toArray()
							.map(perm => permissionsFR[perm] || perm) // Traduit ou garde le nom brut si non traduit
							.join(', ');

						const perms = new EmbedBuilder()
							.setDescription(`🚫 ${interaction.user}, le bot n'a pas les permissions suivantes pour utiliser cette commande : \`${missingPerms}\``)
							.setColor(client.color)

						return interaction.reply({ embeds: [perms], MessageFlags: MessageFlags.Ephemeral });
					}

				}


				if (slashCommand.ownerOnly) {
					const owner = client.db('owners', 'owners.json')
					if (!Object.values(owner).includes(interaction.user.id)) {
						return interaction.reply({ content: "Commande utilisable seulement par les owners du bot.", flags: MessageFlags.Ephemeral });
					}
				}

				if (slashCommand.cooldown) {
					if (cooldown.has(`slash-${slashCommand.name}${interaction.user.id}`)) {
						return interaction.reply({ content: client.config.messages["COOLDOWN_MESSAGE"].replace('<duration>', ms(cooldown.get(`slash-${slashCommand.name}${interaction.user.id}`) - Date.now(), { long: true })) });
					}

					await slashCommand.run(client, interaction);
					cooldown.set(`slash-${slashCommand.name}${interaction.user.id}`, Date.now() + slashCommand.cooldown);
					setTimeout(() => {
						cooldown.delete(`slash-${slashCommand.name}${interaction.user.id}`);
					}, slashCommand.cooldown);
				} else {
					await slashCommand.run(client, interaction);
				}
			} catch (error) {
				// Erreur lors de l'exécution d'une commande slash
				const errorResponse = {
					content: "Une erreur est survenue, vous ne devez pas voir ce message. Veuillez la communiquer au support.", embeds: [
						{
							title: 'Une erreur est survenue',
							description: '```js\n' + error + '```',
							color: 5793266
						}
					], flags: MessageFlags.Ephemeral
				};

				// Vérifier si l'interaction a déjà été deferred ou replied
				if (interaction.deferred) {
					await interaction.editReply(errorResponse);
				} else if (!interaction.replied) {
					await interaction.reply(errorResponse);
				}
			}
		}

		// === SYSTÈME D'AVIS INTERACTIF ===
		// Gestion du bouton "Récupérer mon VIP" avec système d'avis
		if (interaction.isButton() && interaction.customId === 'accept-vip') {
			await interaction.deferUpdate();
			
			// Créer l'interface de sélection d'étoiles
			const embed = new EmbedBuilder()
				.setColor(client.color)
				.setTitle("⭐ Système d'Avis VIP")
				.setDescription(`**${interaction.user}**, merci de noter votre expérience !\n\nVeuillez sélectionner le nombre d'étoiles pour chaque catégorie :`)
				.setThumbnail(interaction.user.displayAvatarURL({ dynamic: true }))
				.addFields(
					{ name: "⭐ VIP", value: "Pas encore noté", inline: true },
					{ name: "⚡ Efficacité", value: "Pas encore noté", inline: true }
				)
				.setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
				.setTimestamp();

			// Créer les menus de sélection pour chaque catégorie
			const vipMenu = new StringSelectMenuBuilder()
				.setCustomId('avis-vip')
				.setPlaceholder('Noter le VIP (1-5 étoiles)')
				.addOptions([
					{ label: '⭐ (1 étoile)', value: '1', emoji: '⭐' },
					{ label: '⭐⭐ (2 étoiles)', value: '2', emoji: '⭐' },
					{ label: '⭐⭐⭐ (3 étoiles)', value: '3', emoji: '⭐' },
					{ label: '⭐⭐⭐⭐ (4 étoiles)', value: '4', emoji: '⭐' },
					{ label: '⭐⭐⭐⭐⭐ (5 étoiles)', value: '5', emoji: '⭐' }
				]);

			const efficaciteMenu = new StringSelectMenuBuilder()
				.setCustomId('avis-efficacite')
				.setPlaceholder('Noter l\'efficacité (1-5 étoiles)')
				.addOptions([
					{ label: '⭐ (1 étoile)', value: '1', emoji: '⭐' },
					{ label: '⭐⭐ (2 étoiles)', value: '2', emoji: '⭐' },
					{ label: '⭐⭐⭐ (3 étoiles)', value: '3', emoji: '⭐' },
					{ label: '⭐⭐⭐⭐ (4 étoiles)', value: '4', emoji: '⭐' },
					{ label: '⭐⭐⭐⭐⭐ (5 étoiles)', value: '5', emoji: '⭐' }
				]);

			const row1 = new ActionRowBuilder().addComponents(vipMenu);
			const row2 = new ActionRowBuilder().addComponents(efficaciteMenu);
			const row3 = new ActionRowBuilder().addComponents(
				new ButtonBuilder()
					.setCustomId('validate-avis')
					.setLabel('Valider l\'avis')
					.setStyle(ButtonStyle.Success)
					.setEmoji('✅')
					.setDisabled(true)
			);

			// Stocker les données temporaires de l'avis
			if (!client.avisData) client.avisData = new Map();
			client.avisData.set(interaction.user.id, {
				vip: null,
				efficacite: null,
				messageId: null
			});

			const message = await interaction.editReply({ 
				embeds: [embed], 
				components: [row1, row2, row3] 
			});

			client.avisData.get(interaction.user.id).messageId = message.id;
			return;
		}

		// Gestion des menus de sélection d'étoiles
		if (interaction.isStringSelectMenu() && interaction.customId.startsWith('avis-')) {
			const userId = interaction.user.id;
			if (!client.avisData || !client.avisData.has(userId)) return;

			const userData = client.avisData.get(userId);
			const stars = parseInt(interaction.values[0]);

			// Mettre à jour les données selon le menu sélectionné
			switch (interaction.customId) {
				case 'avis-vip':
					userData.vip = stars;
					break;
				case 'avis-efficacite':
					userData.efficacite = stars;
					break;
			}

			// Mettre à jour l'embed avec les nouvelles notes
			const embed = new EmbedBuilder()
				.setColor(client.color)
				.setTitle("⭐ Système d'Avis VIP")
				.setDescription(`**${interaction.user}**, merci de noter votre expérience !\n\nVeuillez sélectionner le nombre d'étoiles pour chaque catégorie :`)
				.setThumbnail(interaction.user.displayAvatarURL({ dynamic: true }))
				.addFields(
					{ 
						name: "⭐ VIP", 
						value: userData.vip ? '⭐'.repeat(userData.vip) : "Pas encore noté", 
						inline: true 
					},
					{ 
						name: "⚡ Efficacité", 
						value: userData.efficacite ? '⭐'.repeat(userData.efficacite) : "Pas encore noté", 
						inline: true 
					}
				)
				.setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
				.setTimestamp();

			// Vérifier si toutes les catégories sont notées
			const allRated = userData.vip && userData.efficacite;
			
			// Mettre à jour le bouton de validation
			const components = interaction.message.components.map((row, index) => {
				if (index === 2) { // Dernière ligne avec le bouton de validation
					const validateButton = new ButtonBuilder()
						.setCustomId('validate-avis')
						.setLabel('Valider mon avis')
						.setStyle(ButtonStyle.Success)
						.setEmoji('✅')
						.setDisabled(!allRated);
					
					return new ActionRowBuilder().addComponents(validateButton);
				}
				return ActionRowBuilder.from(row);
			});

			await interaction.update({ embeds: [embed], components });
			return;
		}

		// Gestion de la validation de l'avis
		if (interaction.isButton() && interaction.customId === 'validate-avis') {
			const userId = interaction.user.id;
			if (!client.avisData || !client.avisData.has(userId)) return;

			const userData = client.avisData.get(userId);
			
			// Créer l'embed final pour le canal VIP
			const responseEmbed = new EmbedBuilder()
				.setColor(client.color)
				.setTitle("📣 Avis sur le VIP")
				.setDescription(`**Utilisateur :** ${interaction.user} (\`${interaction.user.globalName || "Aucun pseudo global"}\` - \`${interaction.user.id}\`)`)
				.setThumbnail(interaction.user.displayAvatarURL({ dynamic: true }))
				.addFields(
					{ 
						name: ":speech_balloon: Avis", 
						value: `VIP : ${'⭐'.repeat(userData.vip)}\nEfficacité : ${'⭐'.repeat(userData.efficacite)}` 
					},
					{ name: ":date: Date", value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: false }
				)
				.setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url })
				.setTimestamp();

			// Envoyer l'avis dans le canal VIP
			interaction.guild.channels.cache.get(client.config.config.ChannelVIP)?.send({ embeds: [responseEmbed] });

			// Créer l'embed de logs
			const embedLogs = new EmbedBuilder()
				.setTitle('VIP donné à un utilisateur')
				.setColor(client.color)
				.setThumbnail(interaction.user.displayAvatarURL({ dynamic: true }))
				.setFields(
					{
						name: "Utilisateur",
						value: `${interaction.user} \`\`${interaction.user.username} - ${interaction.user.id}\`\``,
					},
					{
						name: "Avis",
						value: `VIP : ${'⭐'.repeat(userData.vip)}\nEfficacité : ${'⭐'.repeat(userData.efficacite)}`,
					}
				)
				.setFooter({ text: client.config.footer.text, iconURL: client.config.footer.icon_url });

			// Envoyer les logs
			const configData = client.db('guild', interaction.guild.id);
			interaction.guild.channels.cache.get(configData.ChannelLogs['LogsVIP'])?.send({ embeds: [embedLogs] });

			// Donner le rôle VIP
			const member = await interaction.guild.members.fetch(interaction.user.id);
			await member.roles?.add(client.config.config.RoleVIP);

			// Désactiver tous les composants et afficher le message de succès
			const disabledComponents = [
				new ActionRowBuilder().addComponents(
					new StringSelectMenuBuilder()
						.setCustomId('avis-vip')
						.setPlaceholder('Noter le VIP (1-5 étoiles)')
						.setDisabled(true)
						.addOptions([{ label: 'Désactivé', value: 'disabled' }])
				),
				new ActionRowBuilder().addComponents(
					new StringSelectMenuBuilder()
						.setCustomId('avis-efficacite')
						.setPlaceholder('Noter l\'efficacité (1-5 étoiles)')
						.setDisabled(true)
						.addOptions([{ label: 'Désactivé', value: 'disabled' }])
				),
				new ActionRowBuilder().addComponents(
					new ButtonBuilder()
						.setCustomId('validate-avis')
						.setLabel('Avis validé')
						.setStyle(ButtonStyle.Success)
						.setEmoji('✅')
						.setDisabled(true)
				)
			];

			try {
				await interaction.update({ 
					content: `${client.config.emoji.yes} *Votre avis a été envoyé avec succès dans <#${client.config.config.ChannelVIP}> ! Votre rôle VIP vous a été attribué.*`, 
					components: disabledComponents 
				});
			} catch (error) {
				// Ignorer l'erreur si le message a été supprimé
				if (error.code !== 10008) {
					console.error('Erreur lors de la mise à jour du message d\'avis:', error);
				}
			}

			// Nettoyer les données temporaires
			client.avisData.delete(userId);
			return;
		}
		// === FIN SYSTÈME D'AVIS INTERACTIF ===

		if (interaction.isButton()) {
			let button = client.buttons.get(interaction.customId);

			if (!button) {
				const buttonPrefix = interaction.customId.split('_').slice(0, 2).join('_'); // Ex: "giveaway_join"
				button = client.buttons.get(buttonPrefix);
			}

			if (!button) return;

			try {
				await button.run(client, interaction);
			} catch (error) {
				// Erreur lors de l'exécution d'un bouton
			}
		}

		if (interaction.isStringSelectMenu()) {
			let selectMenu = client.buttons.get(interaction.customId);

			if (!selectMenu) {
				const selectPrefix = interaction.customId.split('-').slice(0, 2).join('-'); // Ex: "ticket-category"
				selectMenu = client.buttons.get(selectPrefix);
			}

			if (!selectMenu) return;

			try {
				await selectMenu.run(client, interaction);
			} catch (error) {
				// Erreur lors de l'exécution d'un menu déroulant
			}
		}
	}
};
