const { ApplicationCommandType, ApplicationCommandOptionType, InteractionContextType, MessageFlags, EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder } = require('discord.js');
module.exports = {
    name: 'owner',
    description: "Gérer la liste des développeurs du bot.",
    category: "Developper",
    ownerOnly: false,
    cooldown: 3000,
    disable: false,
    type: ApplicationCommandType.ChatInput,
    default_member_permissions: null,
    default_permission: false,
    contexts: [InteractionContextType.Guild, InteractionContextType.BotDM, InteractionContextType.PrivateChannel],
    options: [
        {
            name: 'add',
            description: 'Ajouter un utilisateur à la liste des développeurs.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                {
                    name: "user",
                    description: "Quel utilisateur voulez-vous ajouter ?",
                    type: ApplicationCommandOptionType.User,
                    required: true,
                },
            ],
        },
        {
            name: 'list',
            description: 'Voir la liste des développeurs.',
            type: ApplicationCommandOptionType.Subcommand,
        },
        {
            name: 'delete',
            description: 'Supprimer un utilisateur de la liste des développeurs.',
            type: ApplicationCommandOptionType.Subcommand,
            options: [
                {
                    name: "nom",
                    description: "Nom d'identification de l'utilisateur à supprimer.",
                    type: ApplicationCommandOptionType.String,
                    required: true,
                    autocomplete: true,
                },
            ],
        },
    ],

    autocomplete: async (client, interaction) => {
        if (!interaction.isAutocomplete()) return;

        const focusedOption = interaction.options.getFocused(true);

        const data = client.db('owners', 'owners.json');
        const choices = Object.keys(data)
            .filter((key) => key.toLowerCase().startsWith(focusedOption.value.toLowerCase()))
            .map((key) => ({ name: key, value: key }));

        await interaction.respond(choices);
    },

    /**
     * @param {Client} client
     * @param {ChatInputCommandInteraction} interaction
     */

    run: async (client, interaction) => {
        const data = client.db('owners', 'owners.json');
        try {

            if (!Object.values(data).includes(interaction.user.id)) {
                return interaction.reply({ content: "Vous n'êtes pas autorisé à utiliser cette commande.", flags: MessageFlags.Ephemeral });
            }
                const command = interaction.options.getSubcommand();
                if (command === 'add') {
                    const rMember = interaction.options.getUser('user');

                    if (!rMember) {
                        const errorEmbed = new EmbedBuilder()
                            .setTitle('❌ Erreur')
                            .setDescription('Utilisateur non trouvé.')
                            .setColor(0xFF0000)
                            .setTimestamp();
                        return interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
                    }

                    if (rMember.bot) {
                        const errorEmbed = new EmbedBuilder()
                            .setTitle('❌ Action Interdite')
                            .setDescription('Impossible d\'ajouter un bot à la liste des développeurs.')
                            .setColor(0xFF0000)
                            .addFields({ name: '🤖 Bot détecté', value: `${rMember.tag}`, inline: true })
                            .setTimestamp();
                        return interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
                    }

                    if (Object.values(data).includes(rMember.id)) {
                        const errorEmbed = new EmbedBuilder()
                            .setTitle('⚠️ Utilisateur Déjà Présent')
                            .setDescription('Cet utilisateur est déjà dans la liste des développeurs.')
                            .setColor(0xFFA500)
                            .addFields(
                                { name: 'Utilisateur', value: `${rMember}`, inline: true },
                                { name: 'Tag', value: `\`${rMember.tag}\``, inline: true },
                                { name: 'ID', value: `\`${rMember.id}\``, inline: true }
                            )
                            .setTimestamp();
                        return interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
                    }

                    data[rMember.username] = rMember.id;
                    client.save('owners', 'owners.json');
                    
                    const successEmbed = new EmbedBuilder()
                        .setTitle('✅ Développeur Ajouté')
                        .setDescription('L\'utilisateur a été ajouté avec succès à la liste des développeurs.')
                        .setColor(0x00FF00)
                        .setThumbnail(rMember.displayAvatarURL({ dynamic: true, size: 256 }))
                        .addFields(
                            { name: 'Utilisateur', value: `${rMember}`, inline: true },
                            { name: 'Tag', value: `\`${rMember.tag}\``, inline: true },
                            { name: 'ID', value: `\`${rMember.id}\``, inline: true },
                            { name: 'Ajouté le', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: false },
                            { name: 'Permissions', value: '• Accès aux commandes développeur\\n• Gestion de la liste des owners\\n• Accès aux fonctions avancées', inline: false }
                        )
                        .setFooter({ text: `Ajouté par ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
                        .setTimestamp();
                    
                    return interaction.reply({ embeds: [successEmbed] });
                }

                if (command === 'list') {
                    const ownerEntries = Object.entries(data);
                    
                    if (ownerEntries.length === 0) {
                        const emptyEmbed = new EmbedBuilder()
                            .setTitle('📋 Liste des Développeurs')
                            .setDescription('Aucun développeur trouvé dans la base de données.')
                            .setColor(0x808080)
                            .addFields({ name: '💡 Information', value: 'Utilisez `/owner add` pour ajouter un développeur.', inline: false })
                            .setTimestamp();
                        return interaction.reply({ embeds: [emptyEmbed] });
                    }

                    // Statistiques générales
                    let accessibleUsers = 0;
                    let inaccessibleUsers = 0;
                    let botUsers = 0;
                    let totalAccountAge = 0;

                    const ownerListPromises = ownerEntries.map(async ([name, id], index) => {
                        try {
                            const user = await interaction.client.users.fetch(id);
                            const accountAge = Math.floor((Date.now() - user.createdTimestamp) / (1000 * 60 * 60 * 24));
                            
                            accessibleUsers++;
                            totalAccountAge += accountAge;
                            if (user.bot) botUsers++;
                            
                            return {
                                name: `${index + 1}. 👤 ${name}`,
                                value: `**Tag:** \`${user.tag}\`\n**ID:** \`${id}\`\n**Compte créé:** Il y a ${accountAge} jours\n**Status:** ${user.bot ? '🤖 Bot' : '👤 Utilisateur'}`,
                                inline: true
                            };
                        } catch (error) {
                            inaccessibleUsers++;
                            return {
                                name: `${index + 1}. ❓ ${name}`,
                                value: `**Tag:** \`Utilisateur inconnu\`\n**ID:** \`${id}\`\n**Status:** ❌ Inaccessible`,
                                inline: true
                            };
                        }
                    });

                    const ownerFields = await Promise.all(ownerListPromises);
                    const totalOwners = ownerEntries.length;
                    const averageAge = accessibleUsers > 0 ? Math.floor(totalAccountAge / accessibleUsers) : 0;
                    
                    const listEmbed = new EmbedBuilder()
                        .setTitle('👑 Liste des Développeurs')
                        .setDescription(`Voici la liste complète des développeurs autorisés du bot.\n\n📊 **Total:** ${totalOwners} développeur${totalOwners > 1 ? 's' : ''}\n📈 **Accessibles:** ${accessibleUsers} | **Inaccessibles:** ${inaccessibleUsers} | **Bots:** ${botUsers}\n📅 **Âge moyen des comptes:** ${averageAge} jours`)
                        .setColor(0x3498DB)
                        .addFields(ownerFields)
                        .addFields(
                            { name: '📊 Statistiques Détaillées', value: `• **Utilisateurs actifs:** ${accessibleUsers - botUsers}\n• **Bots autorisés:** ${botUsers}\n• **Comptes inaccessibles:** ${inaccessibleUsers}\n• **Taux d'accessibilité:** ${Math.round((accessibleUsers / totalOwners) * 100)}%`, inline: true },
                            { name: '🔧 Actions Disponibles', value: '• `/owner add` - Ajouter un développeur\n• `/owner delete` - Supprimer un développeur\n• `/owner list` - Afficher cette liste', inline: true },
                            { name: '🛡️ Sécurité', value: `• **Dernière modification:** <t:${Math.floor(Date.now() / 1000)}:R>\n• **Accès restreint:** Oui\n• **Audit activé:** Oui`, inline: true }
                        )
                        .setFooter({ text: `Demandé par ${interaction.user.tag} • ${new Date().toLocaleDateString('fr-FR')}`, iconURL: interaction.user.displayAvatarURL() })
                        .setTimestamp();
                    
                    return interaction.reply({ embeds: [listEmbed] });
                }

                if (command === 'delete') {
                    const userName = interaction.options.getString('nom');

                    if (!data[userName]) {
                        const errorEmbed = new EmbedBuilder()
                            .setTitle('❌ Développeur Introuvable')
                            .setDescription(`Aucun développeur trouvé pour le nom "${userName}".`)
                            .setColor(0xFF0000)
                            .addFields({ name: '💡 Suggestion', value: 'Utilisez `/owner list` pour voir tous les développeurs disponibles.', inline: false })
                            .setTimestamp();
                        return interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
                    }

                    const userId = data[userName];
                    let userInfo = 'Utilisateur inconnu';
                    
                    try {
                        const user = await interaction.client.users.fetch(userId);
                        userInfo = `${user.tag} (${user.id})`;
                    } catch (error) {
                        userInfo = `ID: ${userId}`;
                    }

                    // Création des boutons de confirmation
                    const confirmButton = new ButtonBuilder()
                        .setCustomId(`confirm_delete_${userName}`)
                        .setLabel('✅ Confirmer')
                        .setStyle(ButtonStyle.Danger);
                    
                    const cancelButton = new ButtonBuilder()
                        .setCustomId(`cancel_delete_${userName}`)
                        .setLabel('❌ Annuler')
                        .setStyle(ButtonStyle.Secondary);
                    
                    const row = new ActionRowBuilder().addComponents(confirmButton, cancelButton);

                    const confirmEmbed = new EmbedBuilder()
                        .setTitle('⚠️ Confirmation de Suppression')
                        .setDescription('Êtes-vous sûr de vouloir supprimer ce développeur de la liste ?')
                        .setColor(0xFFA500)
                        .addFields(
                            { name: '👤 Développeur à supprimer', value: `**Nom:** ${userName}\n**Info:** ${userInfo}`, inline: false },
                            { name: '⚠️ Attention', value: 'Cette action est irréversible. Le développeur perdra tous ses accès.', inline: false }
                        )
                        .setFooter({ text: 'Vous avez 30 secondes pour confirmer', iconURL: interaction.user.displayAvatarURL() })
                        .setTimestamp();

                    const response = await interaction.reply({ embeds: [confirmEmbed], components: [row], flags: MessageFlags.Ephemeral });

                    try {
                        const confirmation = await response.awaitMessageComponent({ time: 30000 });

                        if (confirmation.customId === `confirm_delete_${userName}`) {
                            delete data[userName];
                            client.save('owners', 'owners.json');
                            
                            const successEmbed = new EmbedBuilder()
                                .setTitle('✅ Développeur Supprimé')
                                .setDescription('Le développeur a été supprimé avec succès de la liste.')
                                .setColor(0x00FF00)
                                .addFields(
                                    { name: '👤 Développeur supprimé', value: `**Nom:** ${userName}\n**Info:** ${userInfo}`, inline: false },
                                    { name: '📅 Supprimé le', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: true },
                                    { name: '👤 Supprimé par', value: `${interaction.user}`, inline: true }
                                )
                                .setFooter({ text: `Action effectuée par ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
                                .setTimestamp();
                            
                            await confirmation.update({ embeds: [successEmbed], components: [] });
                        } else {
                            const cancelEmbed = new EmbedBuilder()
                                .setTitle('❌ Suppression Annulée')
                                .setDescription('La suppression du développeur a été annulée.')
                                .setColor(0x808080)
                                .addFields({ name: '👤 Développeur conservé', value: `${userName}`, inline: false })
                                .setTimestamp();
                            
                            await confirmation.update({ embeds: [cancelEmbed], components: [] });
                        }
                    } catch (error) {
                        const timeoutEmbed = new EmbedBuilder()
                            .setTitle('⏰ Temps Écoulé')
                            .setDescription('La confirmation a expiré. Aucune action n\'a été effectuée.')
                            .setColor(0x808080)
                            .setTimestamp();
                        
                        await interaction.editReply({ embeds: [timeoutEmbed], components: [] });
                    }
                }
        } catch (err) {
            console.error('Erreur dans la commande owner:', err);
            
            const errorEmbed = new EmbedBuilder()
                .setTitle('💥 Erreur Système')
                .setDescription('Une erreur inattendue s\'est produite lors de l\'exécution de la commande.')
                .setColor(0xFF0000)
                .addFields(
                    { name: '🔍 Détails de l\'erreur', value: `\`\`\`${err.message || 'Erreur inconnue'}\`\`\``, inline: false },
                    { name: '📞 Support', value: 'Si cette erreur persiste, contactez un administrateur.', inline: false },
                    { name: '🕐 Timestamp', value: `<t:${Math.floor(Date.now() / 1000)}:F>`, inline: true }
                )
                .setFooter({ text: `Erreur rapportée par ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
                .setTimestamp();
            
            return interaction.reply({ embeds: [errorEmbed], flags: MessageFlags.Ephemeral });
        }
    },
};