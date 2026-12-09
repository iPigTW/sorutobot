import { promises as fs } from "fs";
import { AutocompleteInteraction, ChatInputCommandInteraction, Client, Collection, EmbedBuilder, Events, GatewayIntentBits, Message, MessageFlags, Options, parseEmoji, REST, Routes, SlashCommandBuilder, type SlashCommandOptionsOnlyBuilder } from 'discord.js';
import path from "path";
// importing commands
import dict from "./commands/dict"
import eye from "./commands/react";
import nocurse from "./commands/nocurse";
import count from "./commands/count";
import axios from "axios";

const TOKEN = process.env.TOKEN
const apiUrl = "https://www.sigure.tw/api/dict/jp/search-dict"
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.GuildMessageReactions, GatewayIntentBits.MessageContent] });
const DB_PATH = path.join(__dirname, "./db.json");


interface Command {
    data: SlashCommandOptionsOnlyBuilder
    execute(interaction: ChatInputCommandInteraction): void;
    autocomplete?(interaction: AutocompleteInteraction): void;
}

const commands = new Collection<string, Command>();

commands.set(dict.data.name, dict)
commands.set(eye.data.name, eye)
commands.set(nocurse.data.name, nocurse)
commands.set(count.data.name, count)


client.on(Events.ClientReady, readyClient => {
    console.log(`Logged in as ${readyClient.user.tag}!`);
});

client.on(Events.InteractionCreate, async interaction => {
    if (interaction.isChatInputCommand()) {
        const command = commands.get(interaction.commandName);

        if (!command) {
            console.error(`No command matching ${interaction.commandName} was found.`);
            return;
        }

        try {
            await command.execute(interaction);
        } catch (error) {
            console.error(error);
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({
                    content: 'There was an error while executing this command!',
                    flags: MessageFlags.Ephemeral,
                });
            } else {
                await interaction.reply({
                    content: 'There was an error while executing this command!',
                    flags: MessageFlags.Ephemeral,
                });
            }
        }

    }
    if (interaction.isAutocomplete()) {
        const command = commands.get(interaction.commandName);

        if (!command) {
            console.error(`No command matching ${interaction.commandName} was found.`);
            return;
        }

        try {
            await command.autocomplete!(interaction);
        } catch (error) {
            console.error(error);
        }
    }
});

async function fetchLastMessages(message: Message) {
    const author = message.author;
    const channel = message.channel;
    const messages = Array.from((await channel.messages.fetch({ limit: 10, before: message.id })).filter(msg => msg.author === author).values()).reverse();
    let content = "";
    for (const msg of messages) {
        content += msg.content.toLowerCase().replaceAll(" ", "").replaceAll("\n", "");
    }
    return content;
}

client.on("messageCreate", async message => {
    const dbRaw = await fs.readFile(DB_PATH, "utf-8");
    const db = JSON.parse(dbRaw);
    const guilds = db.guilds as Record<string, Record<string, number>>
    if (message.author.bot) return;
    if (guilds[message.guildId!] === undefined) return;
    if (!guilds[message.guildId!]["enabled"]) return;
    const CURSE_WORDS = (await axios.get("https://raw.githubusercontent.com/iPigTW/sorutobot/refs/heads/main/src/curse.json")).data["words"];
    let messageContent = message.content.toLowerCase().replaceAll(" ", "").replaceAll("\n", "");
    let lastMessageContents = await fetchLastMessages(message);
    for (const [id, user] of message.mentions.users) {
        messageContent.replace("<@" + id + ">", user.displayName);
        lastMessageContents.replace("<@" + id + ">", user.displayName);
    }

    for (const curse of CURSE_WORDS) {
        if (messageContent.includes(curse) || lastMessageContents.includes(curse)) {
            let count = guilds[message.guildId!][message.author.id] || 0;
            count += 1
            guilds[message.guildId!][message.author.id] = count;
            await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2));
            await message.reply("你剛罵了 **" + curse + "** 目前講了 **" + count + "** 次髒話")
            break;
        }
    }
})

const commandData = []
for (const cmd of commands) {
    commandData.push(cmd[1].data);
}

const rest = new REST({ version: '10' }).setToken(TOKEN || "");
try {
    await rest.put(Routes.applicationCommands("1531233832664305664"), {
        body: commandData,
    });
    client.login(TOKEN);

} catch (err) {
    console.log(err)
}
