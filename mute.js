const { Client, ApplicationCommandType, ApplicationCommandOptionType, EmbedBuilder, PermissionsBitField, MessageFlags } = require('discord.js');
const moment = require("moment");
moment.locale("fr");

module.exports = {
  name: 'mute',
  description: "Timeout (mute) un membre du serveur.",
  category: "Moderation",
  ownerOnly: false,
  cooldown: 3000,
  disable: false,
  type: ApplicationCommandType.ChatInput,
  default_member_permissions: [PermissionsBitField.Flags.ModerateMembers],
  default_permissions: [
    PermissionsBitField.Flags.ModerateMembers,
    PermissionsBitField.Flags.EmbedLinks,
    PermissionsBitField.Flags.SendMessages
  ],
  options: [
    {
      name: "user",
      description: "Quel membre voulez-vous mute ?",
      type: ApplicationCommandOptionType.User,
      required: true
    },
    {
        name: "durée",
        description: "Durée du mute",
        type: ApplicationCommandOptionType.String,
        required: true,
        choices: [
          { name: '10 minutes', value: '10m' },
          { name: '30 minutes', value: '30m' },
          { name: '1 heure', value: '1h' },
          { name: '6 heures', value: '6h' },
          { name: '12 heures', value: '12h' },
          { name: '1 jour', value: '1d' },
          { name: '3 jours', value: '3d' },
          { name: '7 jours (max)', value: '7d' }
        ]
      },
    {
      name: "raison",
      description: "Pourquoi voulez-vous mute ce membre ?",
      type: ApplicationCommandOptionType.String,
      required: false
    },
  ],

  run: async (client, interaction) => {
    const dataGuild = client.db('guild', interaction.guildId);
    const member = interaction.options.getMember("user");
    const duration = interaction.options.getString("durée");
    const raison = interaction.options.getString("raison") || "Aucune raison spécifiée";

    if (!member) {
        return interaction.reply({ content: "❌ Membre introuvable.", flags: 64 });
    }

    if (!member.moderatable || !member.manageable) {
      return interaction.reply({ content: "❌ Je ne peux pas mute ce membre (rôle supérieur ou permissions manquantes).", flags: MessageFlags.Ephemeral });
    }
    
    if (member.id === interaction.user.id) {
        return interaction.reply({ content: "❌ Tu ne peux pas te mute toi-même.", flags: 64 });
    }

    const ms = {
        '10m': 10 * 60 * 1000,
        '30m': 30 * 60 * 1000,
        '1h': 60 * 60 * 1000,
        '6h': 6 * 60 * 60 * 1000,
        '12h': 12 * 60 * 60 * 1000,
        '1d': 24 * 60 * 60 * 1000,
        '3d': 3 * 24 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000
      }[duration];

    try {
      await member.timeout(ms, raison);

      const embed = new EmbedBuilder()
        .setTitle("🔇 Membre Muté")
        .addFields(
          { name: "👤 Membre", value: `${member.user.tag} (\`${member.id}\`)`, inline: true },
          { name: "🕒 Durée", value: duration, inline: true },
          { name: "📄 Raison", value: raison }
        )
        .setColor(client.color)
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });
      interaction.guild.channels.cache.get(dataGuild.ChannelLogs['Mute'])?.send({ embeds: [embed] });
    } catch (error) {
      return interaction.reply({ content: "❌ Une erreur est survenue lors du mute.", flags: 64 });
    }
  }
};
