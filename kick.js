const { Client, ApplicationCommandType, ApplicationCommandOptionType, EmbedBuilder, PermissionsBitField } = require('discord.js');
const moment = require("moment");
moment.locale("fr");

module.exports = {
  name: 'kick',
  description: "Exclure un membre du serveur.",
  category: "Moderation",
  ownerOnly: false,
  cooldown: 3000,
  disable: false,
  type: ApplicationCommandType.ChatInput,
  default_member_permissions: [PermissionsBitField.Flags.KickMembers],
  default_permissions: [PermissionsBitField.Flags.KickMembers, PermissionsBitField.Flags.EmbedLinks, PermissionsBitField.Flags.SendMessages],
  options: [
    {
      name: "user",
      description: "Quel membre voulez-vous exclure ?",
      type: ApplicationCommandOptionType.User,
      required: true
    },
    {
      name: "raison",
      description: "Pour quel raison voulez-vous exclure ce membre ?",
      type: ApplicationCommandOptionType.String,
      required: true
    },
  ],
  run: async (client, interaction) => {

    const data = client.db('guild', interaction.guild.id);

    const mmember = interaction.options.getUser('user')
    const reason = interaction.options.getString("raison")

    const member = interaction.guild.members.cache.get(mmember.id)

    if (!member) return interaction.reply({content: "Je n'ai pas pus trouver ce membre", flags: MessageFlags.Ephemeral})

    if (!interaction.guild.members.cache.get(client.user.id).permissions.has(PermissionsBitField.Flags.KickMembers))
      return interaction.channel.send(`${client.config.emoji.no} Je n'ai pas pus exclure ${member} vérifier bien que j'ai les permissions requises [KICK_MEMBERS]`)
  
    if (member.id === interaction.user.id) {
      return interaction.channel.send(`${client.config.emoji.no} Vous ne pouvez pas vous exclure !`);
    }
  
    if (member.id === client.user.id) {
      return interaction.channel.send(`${client.config.emoji.no} Tu ne peut pas t'exclure !`);
    }
  
    if (member.id === interaction.guild.ownerID) {
      return interaction.channel.send(`${client.config.emoji.no} Vous ne pouvez pas exclure le propriétaire du serveur !`);
    }
  
    if (interaction.member.roles.highest.position < member.roles.highest.position) {
      return interaction.channel.send(`${client.config.emoji.no} Vous ne pouvez pas exclure cet utilisateur ! Il/Elle a un rôle plus important que le vôtre`)
    }
  
    if (!member.bannable) {
      return interaction.channel.send(`${client.config.emoji.no} Je ne pouvais pas exclure cet utilisateur !`);
    }
  
  
    member.kick(`${reason} | Exclu par ${interaction.user.tag}`);
    

    interaction.reply(`${client.config.emoji.yes} ${member} a été exclu`)
  
    const logsKick = new EmbedBuilder()
      .setColor(client.color)
      .setAuthor({ name: `Un membre a été exclu !`, iconURL: member.displayAvatarURL({ dynamic: true, size: 4096, format: "png", })})
      .setThumbnail(
        member.displayAvatarURL({
          dynamic: true,
          size: 4096,
          format: "png",
        })
      )
      .addFields(
        {
          name: `> Membre`,
          value: `${member} ` + "`" + `| ${member.user.username}#${member.user.discriminator} | ${member.id}` + "`",
          inline: false
        },
        {
          name: `> Modérateur`,
          value: `${interaction.user} ` + "`" + `| ${interaction.user.tag} | ${interaction.user.id}` + "`",
          inline: false,
        },
        {
          name: `> A rejoint le`,
          value: `<t:${Date.parse(member.joinedAt)/1000}> (<t:${Date.parse(member.joinedAt)/1000}:R>)`,
          inline: false,
        },
        {
          name: `> Exclu le`,
          value: `<t:${Date.parse(interaction.createdAt)/1000}> (<t:${Date.parse(interaction.createdAt)/1000}:R>)`,
          inline: false,
        },
        {
          name: `> Raison d'exclusion`,
          value: "`" + reason + "`",
          inline: false,
        } 
      )
      .setFooter({ text: interaction.user.tag, iconURL: interaction.user.displayAvatarURL({ dynamic: true, size: 4096, format: "png",})})
      .setTimestamp();
  
    return interaction.guild.channels.cache.get(data?.ChannelLogs['Kick'])?.send({ embeds: [logsKick] })
  }
};