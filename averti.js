const { Client, ApplicationCommandType, ApplicationCommandOptionType, EmbedBuilder, PermissionsBitField, InteractionContextType, MessageFlags } = require('discord.js');
const moment = require("moment");
moment.locale("fr");

module.exports = {
    name: 'avertir',
    description: "avertir un membre du serveur",
    category: "Moderation",
    ownerOnly: false,
    cooldown: 3000,
    disable: false,
    type: ApplicationCommandType.ChatInput,
    default_member_permissions: [PermissionsBitField.Flags.ManageMessages],
    default_bot_permissions: [PermissionsBitField.Flags.EmbedLinks, PermissionsBitField.Flags.SendMessages],
    contexts: [InteractionContextType.Guild],
    options: [
        {
            name: "user",
            description: "Quel utilisateur voulez-vous avertir ?",
            type: ApplicationCommandOptionType.User,
            required: true
        },
        {
            name: "raison",
            description: "Quelle raison voulez-vous l'avertir ?",
            type: ApplicationCommandOptionType.String,
            required: true
        }
    ],
    /**
     * @param {Client} client
     * @param {ChatInputCommandInteraction} interaction
     */
    run: async (client, interaction) => {

        const data = client.db('guild', interaction.guild.id)
        try {
            await interaction.deferReply();

            const user = interaction.options?.getUser("user")
            const raison = interaction.options?.getString("raison")

            const memberInGuild = await interaction.guild.members.fetch(user.id).catch(() => null);
            if (!memberInGuild) return interaction.editReply({ content: `${client.config.emoji.no} Cette utilisateur n'est pas sur le serveur.` });

            if (memberInGuild.user.id === interaction.user.id) {
                return interaction.editReply({ content: `${client.config.emoji.no} Vous ne pouvez pas vous avertir !` });
            }

            if (memberInGuild.user.id === client.user.id) {
                return interaction.editReply({ content: `${client.config.emoji.no} Je ne peut pas m'avertir !` });
            }

            if (memberInGuild.user.id === interaction.guild.ownerId) return interaction.editReply({ content: `${client.config.emoji.no} Vous ne pouvez pas avertir le créateur du serveur.` })

            if (interaction.member.roles.highest.position <= memberInGuild.roles.highest.position) {
                return interaction.editReply({ content: `${client.config.emoji.no} ${interaction.user} à essayer d'avertir ${memberInGuild} mais son rôle et supérieur au sien.` })
            }

            const now = new Date(Date.now());

            let formattedDate = now.toLocaleString('fr-FR', {
                weekday: 'long', 
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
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

            if (!data.Sanctions.Mod) {
                data.Sanctions.Mod = {};
                client.save('guild', interaction.guild.id);
            }

            if (data.Sanctions.Mod[memberInGuild.user.id]) {
                data.Sanctions.Mod[memberInGuild.user.id].push({
                    userId: user.id,
                    username: user.globalName || user.username,
                    moderatorId: interaction.user.id,
                    staffname: interaction.user.globalName || interaction.user.username,
                    type: "Avertissement",
                    code: randomString(4),
                    reason: raison ? raison : "Aucune raison fournie",
                    date: formattedDate,
                    timestamps: Math.floor(Date.now() / 1000),
                });
            } else {
                data.Sanctions.Mod[memberInGuild.user.id] = [{
                    userId: user.id,
                    username: user.globalName || user.username,
                    moderatorId: interaction.user.id,
                    staffname: interaction.user.globalName || interaction.user.username,
                    type: "Avertissement",
                    code: randomString(4),
                    reason: raison ? raison : "Aucune raison fournie",
                    date: formattedDate,
                    timestamps: Math.floor(Date.now() / 1000),
                }];
            }
            client.save('guild', interaction.guild.id);

            const userSanctions = data.Sanctions.Mod[memberInGuild.user.id] || [];
            const userWarnings = userSanctions.filter(sanction => sanction.type === "Avertissement");

            if (userWarnings?.length <= 1) {

                const EmbedSuiccesWarnMP = new EmbedBuilder()
                    .setAuthor({ name: "Logs Avertissement", iconURL: client.config.footer.icon_url })
                    .setColor(client.color)
                    .setThumbnail(memberInGuild.user.displayAvatarURL({ dynamic: true, size: 4096, format: "png" }))
                    .setDescription(`Vous avez reçu un nouveau avertissement.\nVous avez maintenant ${userWarnings?.length || 0}/3 avertissement !`)
                    .addFields(
                        {
                            name: "> Membre",
                            value: `${memberInGuild} ` + "`" + `| ${memberInGuild.user.username}#${memberInGuild.user.discriminator} | ${memberInGuild.user.id}` + "`",
                            inline: false
                        },
                        {
                            name: "> Modérateur",
                            value: `${interaction.user} ` + "`" + `| ${interaction.user.tag} | ${interaction.user.id}` + "`",
                            inline: false
                        },
                        {
                            name: "> Averti le",
                            value: `<t:${Date.parse(interaction.createdAt) / 1000}> (<t:${Date.parse(interaction.createdAt) / 1000}:R>)`,
                            inline: false
                        },
                        {
                            name: "> Raison de l'avertissement",
                            value: `\`\` ${raison ? raison : "Aucune raison"} \`\``,
                            inline: false
                        })
                    .setFooter({ iconURL: client.config.footer.icon_url, text: client.config.footer.text })

                memberInGuild?.send({ embeds: [EmbedSuiccesWarnMP] }).catch(() => null);
            } else if (userWarnings?.length <= 2) {

                const EmbedSuiccesWarnMP = new EmbedBuilder()
                    .setAuthor({ name: "Logs Avertissement", iconURL: client.config.footer.icon_url })
                    .setColor(client.color)
                    .setThumbnail(memberInGuild.user.displayAvatarURL({ dynamic: true, size: 4096, format: "png" }))
                    .setDescription(`Vous avez reçu un nouveau avertissement.\nVous avez maintenant ${userWarnings?.length || 0}/3 avertissements !`)
                    .addFields(
                        {
                            name: "> Membre",
                            value: `${memberInGuild} ` + "`" + `| ${memberInGuild.user.username}#${memberInGuild.user.discriminator} | ${memberInGuild.user.id}` + "`",
                            inline: false
                        },
                        {
                            name: "> Modérateur",
                            value: `${interaction.user} ` + "`" + `| ${interaction.user.tag} | ${interaction.user.id}` + "`",
                            inline: false
                        },
                        {
                            name: "> Averti le",
                            value: `<t:${Date.parse(interaction.createdAt) / 1000}> (<t:${Date.parse(interaction.createdAt) / 1000}:R>)`,
                            inline: false
                        },
                        {
                            name: "> Raison de l'avertissement",
                            value: `\`\` ${raison ? raison : "Aucune raison"} \`\``,
                            inline: false
                        })
                    .setFooter({ iconURL: client.config.footer.icon_url, text: client.config.footer.text })

                memberInGuild?.send({ embeds: [EmbedSuiccesWarnMP] }).catch(() => null);
            }

            if (userWarnings.length >= 3) {

                if (!interaction.guild.members.me.permissions.has(PermissionsBitField.Flags.BanMembers)) {
                    return interaction.editReply({ content: `${client.config.emoji.no} Je n'ai pas la permission de bannir des membres.` });
                }

                try {
                    const LogsWarn = new EmbedBuilder()
                        .setAuthor({ name: "Logs Avertissement", iconURL: client.config.footer.icon_url })
                        .setColor(client.color)
                        .setThumbnail(memberInGuild.user.displayAvatarURL({ dynamic: true, size: 4096, format: "png" }))
                        .setDescription(`Un membre a été averti ! ${userWarnings?.length}/3 Avertissements)`)
                        .addFields(
                            {
                                name: "> Membre",
                                value: `${memberInGuild} ` + "`" + `| ${memberInGuild.user.username}#${memberInGuild.user.discriminator} | ${memberInGuild.user.id}` + "`",
                                inline: false
                            },
                            {
                                name: "> Modérateur",
                                value: `${interaction.user} ` + "`" + `| ${interaction.user.tag} | ${interaction.user.id}` + "`",
                                inline: false
                            },
                            {
                                name: `> A rejoint le`,
                                value: `${memberInGuild ? `<t:${Date.parse(memberInGuild.joinedAt) / 1000}> (<t:${Date.parse(memberInGuild.joinedAt) / 1000}:R>)` : "`" + `N'est pas sur le serveur.` + "`"}`,
                                inline: false,
                            },
                            {
                                name: "> Averti le",
                                value: `<t:${Date.parse(interaction.createdAt) / 1000}> (<t:${Date.parse(interaction.createdAt) / 1000}:R>)`,
                                inline: false
                            },
                            {
                                name: "> Raison de l'avertissement",
                                value: `\`\` ${raison ? raison : "Aucune raison"} \`\``,
                                inline: false
                            })
                        .setFooter({ iconURL: client.config.footer.icon_url, text: client.config.footer.text })

                    if (data.ChannelLogs && data.ChannelLogs['Avertissement']) {
                        interaction.guild.channels.cache.get(data.ChannelLogs['Avertissement'])?.send({ content: null, embeds: [LogsWarn] });
                    }

                    const LogsBans = new EmbedBuilder()
                        .setAuthor({ name: "Logs Bans", iconURL: client.config.footer.icon_url })
                        .setColor(client.color)
                        .setThumbnail(memberInGuild.user.displayAvatarURL({ dynamic: true, size: 4096, format: "png" }))
                        .setDescription("Un membre a été banni !")
                        .addFields(
                            {
                                name: "> Membre",
                                value: `${memberInGuild} ` + "`" + `| ${memberInGuild.user.username}#${memberInGuild.user.discriminator} | ${memberInGuild.user.id}` + "`",
                                inline: false
                            },
                            {
                                name: "> Modérateur",
                                value: `${interaction.user} ` + "`" + `| ${interaction.user.tag} | ${interaction.user.id}` + "`",
                                inline: false
                            },
                            {
                                name: `> A rejoint le`,
                                value: `${memberInGuild ? `<t:${Date.parse(memberInGuild.joinedAt) / 1000}> (<t:${Date.parse(memberInGuild.joinedAt) / 1000}:R>)` : "`" + `N'est pas sur le serveur.` + "`"}`,
                                inline: false,
                            },
                            {
                                name: "> Banni le",
                                value: `<t:${Date.parse(interaction.createdAt) / 1000}> (<t:${Date.parse(interaction.createdAt) / 1000}:R>)`,
                                inline: false
                            },
                            {
                                name: "> Raison du bannissement",
                                value: `\`\`Banni par ${client.user.username} | Bannissement automatique | 3 avertissements\`\``,
                                inline: false
                            })
                        .setFooter({ iconURL: client.config.footer.icon_url, text: client.config.footer.text })

                    if (data.ChannelLogs && data.ChannelLogs['Bans']) {
                        interaction.guild.channels.cache.get(data.ChannelLogs['Bans'])?.send({ content: null, embeds: [LogsBans] });
                    }

                    const EmbedBanWarnMP = new EmbedBuilder()
                        .setAuthor({ name: "Logs Bans", iconURL: client.config.footer.icon_url })
                        .setColor(client.color)
                        .setThumbnail(memberInGuild.user.displayAvatarURL({ dynamic: true, size: 4096, format: "png" }))
                        .setDescription(`Ban automatique suite à 3 avertissements.`)
                        .addFields(
                            {
                                name: "> Membre",
                                value: `${memberInGuild} ` + "`" + `| ${memberInGuild.user.username}#${memberInGuild.user.discriminator} | ${memberInGuild.user.id}` + "`",
                                inline: false
                            },
                            {
                                name: "> Modérateur",
                                value: `${interaction.user} ` + "`" + `| ${interaction.user.tag} | ${interaction.user.id}` + "`",
                                inline: false
                            },
                            {
                                name: "> Averti le",
                                value: `<t:${Date.parse(interaction.createdAt) / 1000}> (<t:${Date.parse(interaction.createdAt) / 1000}:R>)`,
                                inline: false
                            },
                            {
                                name: "> Raison de l'avertissement",
                                value: `\`\` ${raison ? raison : "Aucune raison"} \`\``,
                                inline: false
                            })
                        .setFooter({ iconURL: client.config.footer.icon_url, text: client.config.footer.text })

                    memberInGuild?.send({ embeds: [EmbedBanWarnMP] }).catch(() => null);

                    await interaction.guild.members.ban(memberInGuild, { reason: `Banni par ${client.user.username} | Bannissement automatique | 3 avertissements` });
                    // data.Sanctions.Mod[memberInGuild.user.id].push({
                    //     userId: user.id,
                    //     username: user.globalName || user.username,
                    //     moderatorId: interaction.user.id,
                    //     staffname: interaction.user.globalName || interaction.user.username,
                    //     type: "Bannissement",
                    //     code: randomString(4),
                    //     reason: `Banni par ${client.user.username} | Bannissement automatique | 3 avertissements`,
                    //     date: formattedDate,
                    //     timestamps: Math.floor(Date.now() / 1000),
                    // })
                    // fs.writeFileSync(filePath, JSON.stringify(data, null, 4))
                    interaction.followUp({ content: `${client.config.emoji.yes} ${memberInGuild} (${memberInGuild.id}) a été banni. (${userWarnings?.length}/3 avertissements)` })

                } catch (error) {

                    let errorMessage = `${client.config.emoji.no} Une erreur est survenue lors du bannissement de ${memberInGuild}.`
                    if (error.code === 50013) errorMessage = `${client.config.emoji.no} Mon rôle n'est pas supérieur au rôle de ${memberInGuild} pour pouvoir le bannir ou je n'ai pas la permission de le bannir.`
                    return interaction.followUp({ content: errorMessage })
                }
            }

            if (userWarnings?.length <= 1) {
                interaction.followUp({ content: `${client.config.emoji.yes} ${memberInGuild} (${memberInGuild.id}) à été averti. (${userWarnings?.length}/3 avertissement)` })

                const LogsWarn = new EmbedBuilder()
                    .setAuthor({ name: "Logs Avertissement", iconURL: client.config.footer.icon_url })
                    .setColor(client.color)
                    .setThumbnail(memberInGuild.user.displayAvatarURL({ dynamic: true, size: 4096, format: "png" }))
                    .setDescription(`Un membre a été averti ! ${userWarnings?.length}/3 Avertissement)`)
                    .addFields(
                        {
                            name: "> Membre",
                            value: `${memberInGuild} ` + "`" + `| ${memberInGuild.user.username}#${memberInGuild.user.discriminator} | ${memberInGuild.user.id}` + "`",
                            inline: false
                        },
                        {
                            name: "> Modérateur",
                            value: `${interaction.user} ` + "`" + `| ${interaction.user.tag} | ${interaction.user.id}` + "`",
                            inline: false
                        },
                        {
                            name: `> A rejoint le`,
                            value: `${memberInGuild ? `<t:${Date.parse(memberInGuild.joinedAt) / 1000}> (<t:${Date.parse(memberInGuild.joinedAt) / 1000}:R>)` : "`" + `N'est pas sur le serveur.` + "`"}`,
                            inline: false,
                        },
                        {
                            name: "> Averti le",
                            value: `<t:${Date.parse(interaction.createdAt) / 1000}> (<t:${Date.parse(interaction.createdAt) / 1000}:R>)`,
                            inline: false
                        },
                        {
                            name: "> Raison de l'avertissement",
                            value: `\`\` ${raison ? raison : "Aucune raison"} \`\``,
                            inline: false
                        })
                    .setFooter({ iconURL: client.config.footer.icon_url, text: client.config.footer.text })

                if (data.ChannelLogs && data.ChannelLogs['Avertissement']) {
                    return interaction.guild.channels.cache.get(data.ChannelLogs['Avertissement'])?.send({ content: null, embeds: [LogsWarn] });
                }
            } else if (userWarnings?.length <= 2) {
                interaction.followUp({ content: `${client.config.emoji.yes} ${memberInGuild} (${memberInGuild.id}) à été averti. (${userWarnings?.length}/3 avertissements)` })

                const LogsWarn2 = new EmbedBuilder()
                    .setAuthor({ name: "Logs Avertissement", iconURL: client.config.footer.icon_url })
                    .setColor(client.color)
                    .setThumbnail(memberInGuild.user.displayAvatarURL({ dynamic: true, size: 4096, format: "png" }))
                    .setDescription(`Un membre a été averti ! ${userWarnings?.length}/3 Avertissements`)
                    .addFields(
                        {
                            name: "> Membre",
                            value: `${memberInGuild} ` + "`" + `| ${memberInGuild.user.username}#${memberInGuild.user.discriminator} | ${memberInGuild.user.id}` + "`",
                            inline: false
                        },
                        {
                            name: "> Modérateur",
                            value: `${interaction.user} ` + "`" + `| ${interaction.user.tag} | ${interaction.user.id}` + "`",
                            inline: false
                        },
                        {
                            name: `> A rejoint le`,
                            value: `${memberInGuild ? `<t:${Date.parse(memberInGuild.joinedAt) / 1000}> (<t:${Date.parse(memberInGuild.joinedAt) / 1000}:R>)` : "`" + `N'est pas sur le serveur.` + "`"}`,
                            inline: false,
                        },
                        {
                            name: "> Averti le",
                            value: `<t:${Date.parse(interaction.createdAt) / 1000}> (<t:${Date.parse(interaction.createdAt) / 1000}:R>)`,
                            inline: false
                        },
                        {
                            name: "> Raison de l'avertissement",
                            value: `\`\` ${raison ? raison : "Aucune raison"} \`\``,
                            inline: false
                        })
                    .setFooter({ iconURL: client.config.footer.icon_url, text: client.config.footer.text })

                if (data.ChannelLogs && data.ChannelLogs['Avertissement']) {
                    return interaction.guild.channels.cache.get(data.ChannelLogs['Avertissement'])?.send({ content: null, embeds: [LogsWarn2] });
                }
            }

        } catch (error) {
            console.log("Erreur :", error);
            if (interaction.deferred) {
                await interaction.editReply({ content: `${client.config.emoji.no} Une erreur est survenue lors de l'exécution de la commande.` });
            } else {
                await interaction.reply({ content: `${client.config.emoji.no} Une erreur est survenue lors de l'exécution de la commande.`, flags: MessageFlags.Ephemeral });
            }
        }
    }
}