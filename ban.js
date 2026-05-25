const { Client, ApplicationCommandType, ApplicationCommandOptionType, EmbedBuilder, PermissionsBitField, MessageFlags } = require('discord.js');
const moment = require("moment");
moment.locale("fr");
const fs = require('fs');
const path = require('path');

module.exports = {
  name: 'ban',
  description: "bannir un membre du serveur.",
  category: "Moderation",
  ownerOnly: false,
  cooldown: 3000,
  disable: false,
  type: ApplicationCommandType.ChatInput,
  default_member_permissions: [PermissionsBitField.Flags.BanMembers],
  default_bot_permissions: [PermissionsBitField.Flags.BanMembers, PermissionsBitField.Flags.EmbedLinks, PermissionsBitField.Flags.SendMessages],
  options: [
    {
      name: "user",
      description: "Quel membre voulez-vous bannir ?",
      type: ApplicationCommandOptionType.User,
      required: true
    },
    {
      name: "raison",
      description: "Pour quel raison voulez-vous bannir ce membre ?",
      type: ApplicationCommandOptionType.String,
      required: true
    },
  ],
  run: async (client, interaction) => {

    const data = client.db('guild', interaction.guild.id);

    if (!data.Sanctions.Mod) data.Sanctions.Mod = {};
    client.save('guild', interaction.guild.id);

    const user = interaction.options?.getUser("user")
    const raison = interaction.options?.getString("raison")


    if (!user) {
      return interaction.reply({
        content: "Cette utilisateur n'est pas valide. Veuillez vérifier l'ID de l'utilisateur pour le bannir du serveur.",
        flags: MessageFlags.Ephemeral
      });
    }



    const memberInGuild = await interaction.guild.members.fetch(user).catch(() => null);

    if (interaction.member.roles.highest.position <= memberInGuild.roles.highest.position) {
      return interaction.reply({ content: `${client.config.emoji.no} ${interaction.user} à essayer de bannir ${memberInGuild} mais son rôle et supérieur au sien.` });
    }

    const botMember = await interaction.guild.members.fetchMe();
    if (!botMember.permissions.has(PermissionsBitField.Flags.BanMembers)) {
      return interaction.reply({
        content: `${client.config.emoji.no} Je n'ai pas pus bannir ${user} vérifier bien que j'ai les permissions requises [BAN_MEMBERS]`,
        flags: MessageFlags.Ephemeral
      });
    }

    if (memberInGuild && botMember.roles.highest.position <= memberInGuild.roles.highest.position) {
      return interaction.reply({
        content: "Je ne peux pas bannir ce membre, son rôle est supérieur ou égal au mien.",
        flags: MessageFlags.Ephemeral
      });
    }


    if (user.id === interaction.user.id) {
      return interaction.reply({ content: `${client.config.emoji.no} Vous ne pouvez pas vous bannir !`, flags: MessageFlags.Ephemeral });
    }

    if (user.id === client.user.id) {
      return interaction.reply({ content: `${client.config.emoji.no} Je ne peut pas me bannir !`, flags: MessageFlags.Ephemeral });
    }

    if (user?.id === interaction.guild.ownerId) { return interaction.reply({ content: `${client.config.emoji.no} Impossible de bannir le propriétaire du serveur.` }) };
    try {
      const LogsBan = new EmbedBuilder()
        .setAuthor({ name: "Logs Bans", url: client.config.support })
        .setColor(client.color)
        .setThumbnail(user.displayAvatarURL({ dynamic: true, size: 4096, format: "png" }))
        .setDescription("Un membre a été banni !")
        .addFields({
          name: "> Membre",
          value: `${user} ` + "`" + `| ${user.username}#${user.discriminator} | ${user.id}` + "`",
          inline: false
        },
          {
            name: "> Modérateur",
            value: `${interaction.user} ` + "`" + `| ${interaction.user.tag} | ${interaction.user.id}` + "`",
            inline: false
          },
          {
            name: `> A rejoint le`,
            value: `${memberInGuild ? `<t:${Date.parse(memberInGuild.joinedAt) / 1000}> (<t:${Date.parse(memberInGuild.joinedAt) / 1000}:R>)` : "`" + `N'étais pas sur le serveur` + "`"}`,
            inline: false,
          },
          {
            name: "> Banni le",
            value: `<t:${Date.parse(interaction.createdAt) / 1000}> (<t:${Date.parse(interaction.createdAt) / 1000}:R>)`,
            inline: false
          },
          {
            name: "> Raison du bannissement",
            value: ` \`\` ${raison} \`\` `,
            inline: false
          })
        .setFooter({ iconURL: client.config.footer.logo, text: client.config.footer.server })

      await interaction.guild.bans.create(user.id, { reason: `${raison} | Banni par ${interaction.user.tag}` });
      data.Sanctions.BansCount[interaction.user.id] = (data.Sanctions.BansCount[interaction.user.id] || 0) + 1;


      const now = new Date(Date.now());

      let formattedDate = now.toLocaleString('fr-FR', {
        weekday: 'long', // Jour de la semaine (ex. : lundi)
        year: 'numeric', // Année complète
        month: 'long', // Mois en toutes lettres (ex. : janvier)
        day: 'numeric', // Jour du mois
        hour: '2-digit', // Heure (2 chiffres)
        minute: '2-digit', // Minute (2 chiffres)
        second: '2-digit', // Seconde (2 chiffres)
      });

      formattedDate = formattedDate.charAt(0).toUpperCase() + formattedDate.slice(1);

      function randomString(length) {
        const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
        let result = '';
        const charactersLength = characters.length;
        for (let i = 0; i < length; i++) {
          result += characters.charAt(Math.floor(Math.random() * charactersLength));
        }
        return result;
      }

      // Vérification si la clé existe et ajout des données
      if (data.Sanctions.Mod[user.id]) {
        data.Sanctions.Mod[user.id].push({
          userId: user.id,
          username: user.globalName || user.username,
          moderatorId: interaction.user.id,
          staffname: interaction.user.globalName || interaction.user.username,
          type: "Bannissement",
          code: randomString(4),
          reason: raison ? raison : "Aucune raison fournie",
          date: formattedDate,
          timestamps: Math.floor(Date.now() / 1000),
        });
      } else {
        // Si l'utilisateur n'existe pas encore, on crée une nouvelle clé pour lui
        data.Sanctions.Mod[user.id] = [{
          userId: user.id,
          username: user.globalName || user.username,
          moderatorId: interaction.user.id,
          staffname: interaction.user.globalName || interaction.user.username,
          type: "Bannissement",
          code: randomString(4),
          reason: raison,
          date: formattedDate,
          timestamps: Math.floor(Date.now() / 1000),
        }];
      }

      client.save('guild', interaction.guild.id)

      await user.send({ embeds: [LogsBan] }).catch(() => { });
      await interaction.reply({ content: `${user} (${user.id}) a été banni.` });
      if (data.ChannelLogs && data.ChannelLogs['Bans']) {
        interaction.guild.channels.cache.get(data.ChannelLogs['Bans'])?.send({ embeds: [LogsBan] });
      }
    } catch (error) {
      console.log(error)
      let errorMessage = `${client.config.emoji.no} Une erreur est survenue lors du bannissement de ${user.globalName || user.username}.`
      if (error.code === 50013) errorMessage = `${client.config.emoji.no} Mon rôle n'est pas supérieur au rôle de ${memberInGuild} pour pouvoir le bannir ou je n'ai pas la permission de le bannir.`
      return interaction.reply({ content: errorMessage })
    }
  }
}