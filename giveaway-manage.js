const { ApplicationCommandType, ApplicationCommandOptionType, PermissionsBitField, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    name: 'giveaway-manage',
    description: "Gérer les giveaways existants.",
    category: "Giveaways",
    ownerOnly: false,
    cooldown: 3000,
    disable: false,
    type: ApplicationCommandType.ChatInput,
    default_member_permissions: [PermissionsBitField.Flags.ManageGuild],
    default_permissions: [
        PermissionsBitField.Flags.ManageGuild,
        PermissionsBitField.Flags.EmbedLinks,
        PermissionsBitField.Flags.SendMessages
    ],
    options: [
        {
            name: "action",
            description: "Action à effectuer",
            type: ApplicationCommandOptionType.String,
            required: true,
            choices: [
                {
                    name: "Terminer un giveaway",
                    value: "end"
                },
                {
                    name: "Relancer un giveaway",
                    value: "reroll"
                },
                {
                    name: "Supprimer un giveaway",
                    value: "delete"
                },
                {
                    name: "Supprimer tous les giveaways",
                    value: "deleteall"
                },
                {
                    name: "Lister les giveaways actifs",
                    value: "list"
                }
            ]
        },
        {
            name: "giveaway-id",
            description: "ID du giveaway (ex: 1)",
            type: ApplicationCommandOptionType.String,
            required: false
        }
    ],

    run: async (client, interaction) => {
        const action = interaction.options.getString("action");
        let giveawayId = interaction.options.getString("giveaway-id");
        
        client.reload('giveaway', interaction.guildId);
        const giveawayData = client.db('giveaway', interaction.guildId) || {};

        if (giveawayId && !giveawayId.startsWith('giveaway_')) {
            giveawayId = `giveaway_${giveawayId}`;
        }

        switch (action) {
            case "list":
                await listGiveaways(client, interaction, giveawayData);
                break;
            
            case "end":
                if (!giveawayId) {
                    return interaction.reply({
                        content: "❌ Vous devez spécifier l'ID du giveaway à terminer.",
                        flags: 64
                    });
                }
                await endGiveawayManually(client, interaction, giveawayData, giveawayId);
                break;
            
            case "reroll":
                if (!giveawayId) {
                    return interaction.reply({
                        content: "❌ Vous devez spécifier l'ID du giveaway à relancer.",
                        flags: 64
                    });
                }
                await rerollGiveaway(client, interaction, giveawayData, giveawayId);
                break;
            
            case "delete":
                if (!giveawayId) {
                    return interaction.reply({
                        content: "❌ Vous devez spécifier l'ID du giveaway à supprimer.",
                        flags: 64
                    });
                }
                await deleteGiveaway(client, interaction, giveawayData, giveawayId);
                break;
            
            case "deleteall":
                await deleteAllGiveaways(client, interaction, giveawayData);
                break;
        }
    }
};

// Fonction pour lister les giveaways actifs
async function listGiveaways(client, interaction, giveawayData) {
    const activeGiveaways = Object.entries(giveawayData)
        .filter(([key, giveaway]) => key !== 'ID' && !giveaway.ended && giveaway.endTime > Date.now())
        .map(([key, giveaway]) => {
            const timeLeft = Math.floor((giveaway.endTime - Date.now()) / 1000);
            return `**${key}** - ${giveaway.prize}\n└ Participants: ${giveaway.participants?.length || 0} | Se termine: <t:${Math.floor(giveaway.endTime / 1000)}:R>`;
        });

    if (activeGiveaways.length === 0) {
        return interaction.reply({
            content: "📋 Aucun giveaway actif sur ce serveur.",
            flags: 64
        });
    }

    const embed = new EmbedBuilder()
        .setTitle("🎉 Giveaways Actifs")
        .setDescription(activeGiveaways.join('\n\n'))
        .setColor(client.color)
        .setTimestamp();

    interaction.reply({ embeds: [embed], flags: 64 });
}

// Fonction pour terminer manuellement un giveaway
async function endGiveawayManually(client, interaction, giveawayData, giveawayId) {
    if (!giveawayData[giveawayId]) {
        return interaction.reply({
            content: "❌ Giveaway introuvable.",
            flags: 64
        });
    }

    const giveaway = giveawayData[giveawayId];

    if (giveaway.ended) {
        return interaction.reply({
            content: "❌ Ce giveaway est déjà terminé.",
            flags: 64
        });
    }

    try {
        const channel = interaction.guild.channels.cache.get(giveaway.channelId);
        if (!channel) {
            return interaction.reply({
                content: "❌ Canal du giveaway introuvable.",
                flags: 64
            });
        }

        const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);
        if (!message) {
            return interaction.reply({
                content: "❌ Message du giveaway introuvable.",
                flags: 64
            });
        }

        if (giveaway.participants.length === 0) {
            const embed = new EmbedBuilder()
                .setTitle("🎉 GIVEAWAY TERMINÉ 🎉")
                .setDescription(`**Prix:** ${giveaway.prize}\n\n❌ Aucun participant ! Le giveaway est annulé.`)
                .setColor("#FF0000")
                .setTimestamp()
                .setFooter({ text: `ID: ${giveawayId}` });

            await message.edit({ embeds: [embed], components: [] });
        } else {
            const shuffled = [...giveaway.participants].sort(() => 0.5 - Math.random());
            const winners = shuffled.slice(0, Math.min(giveaway.winners, giveaway.participants.length));

            const embed = new EmbedBuilder()
                .setTitle("🎉 GIVEAWAY TERMINÉ 🎉")
                .setDescription(`**Prix:** ${giveaway.prize}\n\n**Gagnant(s):** ${winners.map(id => `<@${id}>`).join(', ')}\n\n**Participants:** ${giveaway.participants.length}`)
                .setColor("#00FF00")
                .setTimestamp()
                .setFooter({ text: `ID: ${giveawayId}` });

            await message.edit({ embeds: [embed], components: [] });
            await channel.send(`🎉 Félicitations ${winners.map(id => `<@${id}>`).join(', ')} ! Vous avez gagné **${giveaway.prize}** !`);
        }

        giveaway.ended = true;
        client.save('giveaway', interaction.guildId);

        interaction.reply({
            content: `✅ Giveaway **${giveawayId}** terminé avec succès !`,
            flags: 64
        });

    } catch (error) {
        console.error('Erreur lors de la fin manuelle du giveaway:', error);
        interaction.reply({
            content: "❌ Une erreur est survenue lors de la fin du giveaway.",
            flags: 64
        });
    }
}

// Fonction pour relancer un giveaway
async function rerollGiveaway(client, interaction, giveawayData, giveawayId) {
    if (!giveawayData[giveawayId]) {
        return interaction.reply({
            content: "❌ Giveaway introuvable.",
            flags: 64
        });
    }

    const giveaway = giveawayData[giveawayId];

    if (!giveaway.ended) {
        return interaction.reply({
            content: "❌ Ce giveaway n'est pas encore terminé.",
            flags: 64
        });
    }

    if (giveaway.participants.length === 0) {
        return interaction.reply({
            content: "❌ Aucun participant pour relancer le giveaway.",
            flags: 64
        });
    }

    try {
        const channel = interaction.guild.channels.cache.get(giveaway.channelId);
        if (!channel) {
            return interaction.reply({
                content: "❌ Canal du giveaway introuvable.",
                flags: 64
            });
        }

        const shuffled = [...giveaway.participants].sort(() => 0.5 - Math.random());
        const newWinners = shuffled.slice(0, Math.min(giveaway.winners, giveaway.participants.length));

        await channel.send(`🎉 **NOUVEAU TIRAGE !** Félicitations ${newWinners.map(id => `<@${id}>`).join(', ')} ! Vous avez gagné **${giveaway.prize}** !`);

        interaction.reply({
            content: `✅ Giveaway **${giveawayId}** relancé avec succès !\nNouveaux gagnants: ${newWinners.map(id => `<@${id}>`).join(', ')}`,
            flags: 64
        });

    } catch (error) {
        console.error('Erreur lors du relancement du giveaway:', error);
        interaction.reply({
            content: "❌ Une erreur est survenue lors du relancement du giveaway.",
            flags: 64
        });
    }
}

// Fonction pour supprimer un giveaway
async function deleteGiveaway(client, interaction, giveawayData, giveawayId) {
    if (!giveawayData[giveawayId]) {
        return interaction.reply({
            content: "❌ Giveaway introuvable.",
            flags: 64
        });
    }

    const giveaway = giveawayData[giveawayId];

    try {
        const channel = interaction.guild.channels.cache.get(giveaway.channelId);
        if (channel) {
            const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);
            if (message) {
                await message.delete().catch(() => {});
            }
        }

        delete giveawayData[giveawayId];
        client.save('giveaway', interaction.guildId);

        interaction.reply({
            content: `✅ Giveaway **${giveawayId}** supprimé avec succès !`,
            flags: 64
        });

    } catch (error) {
        console.error('Erreur lors de la suppression du giveaway:', error);
        interaction.reply({
            content: "❌ Une erreur est survenue lors de la suppression du giveaway.",
            flags: 64
        });
    }
}

async function deleteAllGiveaways(client, interaction, giveawayData) {
    const giveawayKeys = Object.keys(giveawayData).filter(key => key !== 'ID');
    
    if (giveawayKeys.length === 0) {
        return interaction.reply({
            content: "📋 Aucun giveaway à supprimer sur ce serveur.",
            flags: 64
        });
    }

    try {
        let deletedCount = 0;
        let errorCount = 0;

        for (const giveawayId of giveawayKeys) {
            const giveaway = giveawayData[giveawayId];
            
            try {
                delete giveawayData[giveawayId];
                deletedCount++;
            } catch (error) {
                console.log(`Erreur lors de la suppression du giveaway ${giveawayId}:`, error);
                errorCount++;
            }
        }

        // Sauvegarder les modifications
        client.save('giveaway', interaction.guildId);

        let responseMessage = `✅ **${deletedCount}** giveaway(s) supprimé(s) avec succès !`;
        if (errorCount > 0) {
            responseMessage += `\n⚠️ **${errorCount}** erreur(s) lors de la suppression.`;
        }

        interaction.reply({
            content: responseMessage,
            flags: 64
        });

    } catch (error) {
        console.error('Erreur lors de la suppression de tous les giveaways:', error);
        interaction.reply({
            content: "❌ Une erreur est survenue lors de la suppression des giveaways.",
            flags: 64
        });
    }
}