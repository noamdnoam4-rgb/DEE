const { Client, Collection, GatewayIntentBits, Partials, ActivityType } = require("discord.js");
const fs = require("node:fs");
const path = require("node:path");
const logger = require('./utils/logger');
const client = new Client({
    intents: [ GatewayIntentBits.Guilds, GatewayIntentBits.GuildModeration, GatewayIntentBits.GuildEmojisAndStickers, GatewayIntentBits.GuildIntegrations, GatewayIntentBits.GuildWebhooks, GatewayIntentBits.GuildInvites, GatewayIntentBits.GuildVoiceStates, GatewayIntentBits.GuildMessageReactions, GatewayIntentBits.GuildMessageTyping, GatewayIntentBits.DirectMessages, GatewayIntentBits.DirectMessageReactions, GatewayIntentBits.DirectMessageTyping, GatewayIntentBits.GuildScheduledEvents, GatewayIntentBits.GuildPresences, GatewayIntentBits.GuildMembers, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent ],
    partials: [ Partials.Channel, Partials.GuildMember, Partials.GuildScheduledEvent, Partials.Message, Partials.Reaction, Partials.ThreadMember, Partials.User ],
    restTimeOffset: 0,
    failIfNotExists: false,
    allowedMentions: {
        parse: ["roles", "users", "everyone"],
        repliedUser: false
    }
});

const button = require('./components/button');
require("./components/button")(button)
client.addButton = button


client.commands = new Collection()
client.aliases = new Collection()
client.events = new Collection()
client.slashCommands = new Collection();
client.buttons = new Collection();
client.config = require("./config.json");
module.exports = client;

fs.readdirSync('./Handlers').forEach((handler) => {
	require(`./Handlers/${handler}`)(client)
});

client.login(client.config.TOKEN);

client.color = '#953dc1'
client.colorhex = 0x953dc1

////////////////////////////////////////////////////////////

// Gestion base de donnés => client.save() client.delete() client.db()
client._saveCache = client._saveCache || {};

client.copyExemple = function (folderName, newFileName, templateFile = 'exemple.json') {
  const sourcePath = path.join('db', folderName, templateFile);
  const targetPath = path.join('db', folderName, newFileName);

  if (!fs.existsSync(sourcePath)) {
      throw new Error(`Le fichier modèle "${templateFile}" est introuvable dans ${folderName}.`);
  }

  fs.copyFileSync(sourcePath, targetPath);
};



// Charge et met en cache une référence unique par fichier
client.db = function(folderName, fileName) {
  if (!fileName.endsWith('.json')) fileName += '.json';
  const key = `${folderName}/${fileName}`;
  if (client._saveCache[key]) return client._saveCache[key];  // Retourne la référence cache si déjà chargée

  const folderPath = path.join(__dirname, 'db', folderName);
  if (!fs.existsSync(folderPath)) fs.mkdirSync(folderPath, { recursive: true });

  const filePath = path.join(folderPath, fileName);
  const templateFile = 'exemple.json';
  const templatePath = path.join(folderPath, templateFile);

  if (!fs.existsSync(filePath)) {
    if (!fs.existsSync(templatePath)) {
      throw new Error(`Le fichier modèle "${templateFile}" est introuvable dans ${folderName}.`);
    }
    fs.copyFileSync(templatePath, filePath);
  }

  const raw = fs.readFileSync(filePath, 'utf8');
  const data = JSON.parse(raw);

  client._saveCache[key] = data;  // Stocke la référence dans le cache

  return data;  // Retourne la référence (objet)
};

// Sauvegarde le contenu actuel en cache dans le fichier
client.save = function(folderName, fileName) {
  if (!fileName.endsWith('.json')) fileName += '.json';
  const key = `${folderName}/${fileName}`;
  const data = client._saveCache[key];
  if (!data) throw new Error(`Aucune donnée en cache pour ${key}. Utilise d'abord client.db pour charger le fichier.`);

  const folderPath = path.join(__dirname, 'db', folderName);
  if (!fs.existsSync(folderPath)) fs.mkdirSync(folderPath, { recursive: true });

  const filePath = path.join(folderPath, fileName);
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
};


client.delete = function(folderName, fileName) {
  if (!fileName.endsWith('.json')) fileName += '.json';
  const key = `${folderName}/${fileName}`;

  // Supprime aussi du cache si présent
  if (client._saveCache[key]) delete client._saveCache[key];

  const filePath = path.join(__dirname, 'db', folderName, fileName);

  if (!fs.existsSync(filePath)) {
    throw new Error(`Fichier introuvable : ${filePath}`);
  }

  fs.unlinkSync(filePath);
};

client.reload = function(folderName, fileName) {
  if (!fileName.endsWith('.json')) {
      fileName += '.json';
  }

  const key = `${folderName}/${fileName}`;
  const filePath = path.join(__dirname, 'db', folderName, fileName);

  // Vérifiez si le fichier existe
  if (!fs.existsSync(filePath)) {
      throw new Error(`Le fichier "${fileName}" est introuvable dans ${folderName}.`);
  }

  // Lisez le fichier et parsez les données
  const rawData = fs.readFileSync(filePath, 'utf8');
  const data = JSON.parse(rawData);

  // Mettez à jour le cache avec les nouvelles données
  client._saveCache[key] = data;

  return data;
};