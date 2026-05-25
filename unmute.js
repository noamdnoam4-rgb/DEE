const { Client, ApplicationCommandType, ApplicationCommandOptionType, EmbedBuilder, PermissionsBitField, MessageFlags } = require('discord.js');
const moment = require("moment");
moment.locale("fr");

module.exports = {
    name: 'unmute',
    description: "Retire le timeout (unmute) d'un membre du serveur.",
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
        description: "Quel membre voulez-vous unmute ?",
        type: ApplicationCommandOptionType.User,
        required: true
      },
      {
        name: "raison",
        description: "Pourquoi voulez-vous unmute ce membre ?",
        type: ApplicationCommandOptionType.String,
        required: false
      },
    ],

  run: async (client, interaction) => {
    const dataGuild = client.db('guild', interaction.guildId);
    const member = interaction.options.getMember("user");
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

    if (!member.isCommunicationDisabled()) {
        return interaction.reply({ content: "❌ Ce membre n'est pas actuellement muté.", flags: 64 });
    }

    try {
        await member.timeout(null, raison);

      const embed = new EmbedBuilder()
        .setTitle("🔊 Membre Démuté")
        .addFields(
          { name: "👤 Membre", value: `${member.user.tag} (\`${member.id}\`)`, inline: true },
          { name: "📄 Raison", value: raison }
        )
        .setColor(client.color)
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });
      interaction.guild.channels.cache.get(dataGuild.ChannelLogs['Mute'])?.send({ embeds: [embed] });
    } catch (error) {
      return interaction.reply({ content: "❌ Une erreur est survenue lors du untimeout.", flags: 64 });
    }
  }
};
