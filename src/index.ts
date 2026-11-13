import axios, { type AxiosResponse } from 'axios';
import { Client, Collection, EmbedBuilder, Events, GatewayIntentBits, Options, REST, Routes, SlashCommandBuilder } from 'discord.js';

const TOKEN = process.env.TOKEN
const apiUrl = "https://www.sigure.tw/api/dict/jp/search-dict"
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

interface result {
    word: string,
    kana: string,
    accent: string | null,
    alts: string | null,
    loanword: string | null,
    mean_tw: string
}

interface dictResponse {
    success: boolean,
    results: result[]
}


let dict = new SlashCommandBuilder()
    .setName('dict')
    .setDescription('查找時雨字典')
    .addStringOption(option =>
        option
            .setName('word')
            .setDescription('要搜尋的詞')
            .setRequired(true)
            .setAutocomplete(true)
    );

async function search(word: string | null): Promise<string | AxiosResponse<dictResponse>> {
    try {
        const r: AxiosResponse<dictResponse> = await axios.post(apiUrl, {
            word: word
        })
        return r;
    } catch (err) {
        return "Error: " + err;
    }
}

client.on(Events.ClientReady, readyClient => {
    console.log(`Logged in as ${readyClient.user.tag}!`);
});

client.on(Events.InteractionCreate, async interaction => {
    if (interaction.isChatInputCommand() && interaction.commandName === 'dict') {
        const r = await search(interaction.options.getString("word"));
        if (typeof r === "string") { await interaction.reply(r); return; }
        if (!r.data.success || r.data.results.length == 0) { await interaction.reply("沒有找到對應的單字"); return; }
        const embeds = [];
        const result = r.data.results[0];
        const fields = [{ name: "假名", value: result.kana }, { name: "意思", value: result.mean_tw }];
        if (result.alts) fields.push({ name: "其他寫法", value: result.alts });
        if (result.loanword) fields.push({ name: "外來語由來", value: result.loanword });
        if (result.accent) fields.push({ name: "重音", value: result.accent });
        const embed = new EmbedBuilder().setTitle(result.word).setURL("https://www.sigure.tw/dict/jp/" + result.word).addFields(fields).setFooter({ text: "以上資料來自於時雨の町" });
        embeds.push(embed);
        await interaction.reply({ embeds: embeds });

    }
    if (interaction.isAutocomplete() && interaction.commandName === 'dict') {
        const focusedValue = interaction.options.getFocused();
        if (focusedValue.length === 0) await interaction.respond([{ name: "ソルト", value: "ソルト" }]);
        const r = await search(focusedValue);
        if (typeof r === "string") {
            return;
        }
        const choices: string[] = [];
        for (const result of r.data.results) {
            choices.push(result.word);
        }
        await interaction.respond(choices.map((choice) => ({ name: choice, value: choice })));
    }
});

const rest = new REST({ version: '10' }).setToken(TOKEN);
try {
    await rest.put(Routes.applicationCommands("1531233832664305664"), {
        body: [dict.toJSON()],
    });
    client.login(TOKEN);

} catch (err) {
    console.log(err)
}
