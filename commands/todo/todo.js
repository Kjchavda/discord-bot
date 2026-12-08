import {
    ChannelType,
    MessageFlags,
    PermissionFlagsBits,
    SlashCommandBuilder,
} from "discord.js";

import {
    addUserTodo,
    deleteAllTodos,
    deleteCheckedTodos,
    deleteTodoById,
    getUserTodos,
    markTodoDone,
} from "../../db/database.js";

export const data = new SlashCommandBuilder()
    .setName("todo")
    .setDescription("Todo List commands")
    .addSubcommand((subcommand) =>
        subcommand
            .setName("add")
            .setDescription("Add an item to your todo list.")
            .addStringOption((option) =>
                option.setName("item").setDescription("Set the item for the session").setRequired(true),
            )
            .addStringOption((option) =>
                option
                    .setName("description")
                    .setDescription("Set the description for the item")
            )
    )
    .addSubcommand((subcommand) =>
        subcommand
            .setName("list")
            .setDescription("View your todo list")
            .addUserOption((option) =>
                option
                    .setName("user")
                    .setDescription("View the todo list of someone from your room"))
    )
    .addSubcommand((subcommand) =>
        subcommand
            .setName("done")
            .setDescription("Check off an item from your todo list.")
            .addIntegerOption((option) => 
                option.setName("number").setDescription("The number of the item to check off").setMinValue(1).setRequired(true)
            )
    )
    .addSubcommand((subcommand) =>
        subcommand
            .setName("delete")
            .setDescription("Delete todo items.")
            .addIntegerOption((option) =>
                option
                    .setName("number")
                    .setDescription("Delete a todo by its number")
                    .setMinValue(1),
            )
            .addBooleanOption((option) =>
                option
                    .setName("checked")
                    .setDescription("Delete all checked-off todos"),
            )
            .addBooleanOption((option) =>
                option
                    .setName("all")
                    .setDescription("Delete all of your todos"),
            )
    );

/** @type {import('../../types.js').SlashCommand['execute']} */
export async function execute(interaction) {
    const focusSessions = interaction.client.focusSessions;
    const pomoSessions = interaction.client.pomoSessions;
    const subcommand = interaction.options.getSubcommand();

    if(subcommand === 'add'){
        const item = interaction.options.getString("item");
        const description = interaction.options.getString("description")

        const currentTodos = getUserTodos(interaction.user.id);

        if(currentTodos.length >= 15){
            return interaction.reply({
                content: `You already have a lot of todos! Check some off with \`/todo done {number}\``,
                flags: MessageFlags.Ephemeral,
            });
        }

        addUserTodo(interaction.user.id, item, description);
        return interaction.reply({
            content: `#${currentTodos.length + 1} : ${item} ${description ? `- ${description}`: ``}`
        })
    }

    if (subcommand === 'list') {
        const targetUser = interaction.options.getUser("user") ?? interaction.user;

        if (targetUser.id !== interaction.user.id) {
            const callerChannelId = interaction.member?.voice?.channelId;
            const isActiveRoom =
                focusSessions.has(callerChannelId) || pomoSessions.has(callerChannelId);
            const targetIsInRoom =
                interaction.member?.voice?.channel?.members.has(targetUser.id);

            if (!callerChannelId || !isActiveRoom || !targetIsInRoom) {
                return interaction.reply({
                    content: "You can only view another user's todo list while you are both in the same active Focus or Pomodoro room.",
                    flags: MessageFlags.Ephemeral,
                });
            }
        }

        const list = getUserTodos(targetUser.id);
        if (list.length === 0) {
            return interaction.reply(
                targetUser.id === interaction.user.id
                    ? "You don't have any todos yet."
                    : `${targetUser.username} doesn't have any todos yet.`,
            );
        }

        const lines = list.map((task, index) => {
            const status = task.done ? "✅" : "⬜";
            const description = task.description ? ` - ${task.description}` : "";
            return `${index + 1}. ${status} ${task.item}${description}`;
        });

        return interaction.reply(
            `**${targetUser.id === interaction.user.id ? "Your" : `${targetUser.username}'s`} todo list**\n${lines.join("\n")}`,
        );
    }

    if (subcommand === 'done') {
        const num = interaction.options.getInteger("number");
        const list = getUserTodos(interaction.user.id);

        if (num === null || num > list.length) {
            return interaction.reply({
                content: `Todo #${num} doesn't exist.`,
                flags: MessageFlags.Ephemeral,
            });
        }

        const task = list[num - 1];
        if (task.done) {
            return interaction.reply({
                content: `Todo #${num} is already checked off.`,
                flags: MessageFlags.Ephemeral,
            });
        }

        markTodoDone(task.id);
        return interaction.reply(`Checked off todo #${num}: ${task.item}`);
    }

    if (subcommand === 'delete') {
        const num = interaction.options.getInteger("number");
        const clearChecked = interaction.options.getBoolean("checked") ?? false;
        const clearAll = interaction.options.getBoolean("all") ?? false;

        if (num === null && !clearChecked && !clearAll) {
            return interaction.reply({
                content: "Specify a task number, `checked: True`, or `all: True`.",
                flags: MessageFlags.Ephemeral,
            });
        }

        const selectedOptions = [num !== null, clearChecked, clearAll].filter(Boolean).length;
        if (selectedOptions > 1) {
            return interaction.reply({
                content: "Choose only one deletion option at a time.",
                flags: MessageFlags.Ephemeral,
            });
        }

        if (clearAll) {
            const removedCount = deleteAllTodos(interaction.user.id);
            if (removedCount === 0) {
                return interaction.reply({
                    content: "You don't have any todos to delete.",
                    flags: MessageFlags.Ephemeral,
                });
            }

            return interaction.reply(`Deleted all ${removedCount} todo(s).`);
        } else if (clearChecked) {
            const removedCount = deleteCheckedTodos(interaction.user.id);
            if (removedCount === 0) {
                return interaction.reply({
                    content: "You don't have any checked-off todos to delete.",
                    flags: MessageFlags.Ephemeral,
                });
            }

            return interaction.reply(`Deleted ${removedCount} checked-off todo(s).`);
        } else if (num !== null) {
            const list = getUserTodos(interaction.user.id);
            if (list.length === 0) {
                return interaction.reply({
                    content: "You don't have any todos to delete.",
                    flags: MessageFlags.Ephemeral,
                });
            }

            if (num > list.length) {
                return interaction.reply({
                    content: `Todo #${num} doesn't exist.`,
                    flags: MessageFlags.Ephemeral,
                });
            }

            const targetTask = list[num - 1];
            deleteTodoById(targetTask.id);

            return interaction.reply(
                `Deleted #${num}: ${targetTask.item}. Remaining todos have been renumbered.`,
            );
        }
    }
}