const { Client, ApplicationCommandType, ApplicationCommandOptionType, EmbedBuilder, PermissionsBitField, MessageFlags } = require('discord.js');
const moment = require("moment");
moment.locale("fr");

module.exports = {
  name: 'unban',
  description: "débannir un membre du serveur.",
  category: "Moderation",
  ownerOnly: false,
  cooldown: 3000,
  disable: false,
  type: ApplicationCommandType.ChatInput,
  default_member_permissions: [PermissionsBitField.Flags.BanMembers],
  default_permissions: [PermissionsBitField.Flags.BanMembers, PermissionsBitField.Flags.EmbedLinks, PermissionsBitField.Flags.SendMessages],
  options: [
    {
      name: "user",
      description: "Quel membre voulez-vous débannir ?",
      type: ApplicationCommandOptionType.User,
      required: true
    },
    {
      name: "raison",
      description: "Pour quel raison voulez-vous débannir ce membre ?",
      type: ApplicationCommandOptionType.String,
      required: true
    },
  ],
  run: async (client, interaction) => {

    const data = client.db('guild', interaction.guild?.id);
    if (!interaction.guild.members.cache.get(interaction.user.id).permissions.has(PermissionsBitField.Flags.BanMembers)) return interaction.reply({ content: `${client.config.emoji.no} Vous n'avez pas la permission de débannir des membres!`, flags: MessageFlags.Ephemeral }) // Permissions requises pour utiliser la command

    const user = interaction.options?.getUser("user")
    const raison = interaction.options?.getString("raison")

    const memberuser = await client.users.fetch(user).catch(error => { })
    if (!memberuser) return interaction.reply({ content: `Cette utilisateur n'est pas valide. Veuillez vérifier l'ID de l'utilisateur pour le débannir du serveur.`, flags: MessageFlags.Ephemeral })

    if (!interaction.guild.members.cache.get(client.user.id).permissions.has(PermissionsBitField.Flags.BanMembers))
      return interaction.reply({ content: `${client.config.emoji.no} Je n'ai pas pus débannir ${memberuser} vérifier bien que j'ai les permissions requises [BAN_MEMBERS]` });

    if (memberuser.id === interaction.user.id) {
      return interaction.reply({ content: `${client.config.emoji.no} Vous ne pouvez pas vous débannir !` });
    }

    if (memberuser.id === client.user.id) {
      return interaction.reply({ content: `${client.config.emoji.no} Je ne peut pas me débannir !` });
    }

    if (memberuser.id === interaction.guild.ownerId) return interaction.reply({ content: `Impossible de débannir le créateur du serveur.`, flags: MessageFlags.Ephemeral })

    interaction.guild.bans.fetch().then(async bans => {

      if (bans.size == 0) return interaction.reply({ content: "Il n'y aucun membre banni actuellement sur le serveur !" });

      let BannedID = bans.find(ban => ban.user.id == memberuser)
      if (!BannedID) return await interaction.reply({ content: `Le membre mentionné n'est pas banni sur le serveur !` });

      const LogsDéban = new EmbedBuilder()
        .setAuthor({ name: "Logs Débans", url: client.config.support })
        .setColor(client.color)
        .setThumbnail(memberuser.displayAvatarURL({ dynamic: true, size: 4096, format: "png" }))
        .setDescription("Un membre a été débanni !")
        .addFields({
          name: "> Membre",
          value: `${memberuser} ` + "`" + `| ${memberuser.username}#${memberuser.discriminator} | ${memberuser.id}` + "`",
          inline: false
        },
          {
            name: "> Modérateur",
            value: `${interaction.user} ` + "`" + `| ${interaction.user.tag} | ${interaction.user.id}` + "`",
            inline: false
          },
          {
            name: "> Débanni le",
            value: `<t:${Date.parse(interaction.createdAt) / 1000}> (<t:${Date.parse(interaction.createdAt) / 1000}:R>)`,
            inline: false
          },
          {
            name: "> Raison du débannissement",
            value: "`" + raison + "`",
            inline: false
          })
        .setFooter({ iconURL: client.config.footer.logo, text: client.config.footer.server })

      await interaction.guild.bans.remove(memberuser, { reason: raison })


      if (data.ChannelLogs && data.ChannelLogs['Bans']) {
        interaction.reply({ content: `${memberuser} (${memberuser.id}) a été débanni.` })
        return interaction.guild.channels.cache.get(data.ChannelLogs['Bans'])?.send({ content: `${memberuser} (${memberuser.id}) a été débanni.`, embeds: [LogsDéban] })
      } else {
        return interaction.reply({ content: `${memberuser} (${memberuser.id}) a été débanni.` })
      }
    })
  }
}