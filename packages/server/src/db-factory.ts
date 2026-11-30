import * as memory from "./db.js";
import * as postgres from "./db-postgres.js";

export type {
  Account, ChatMsg, GatherCd, BattleLogRow, MailMsg, QuestState,
} from "./db.js";

const impl = (process.env.DATABASE_URL ? postgres : memory) as typeof memory;

export const getAccountByEmail = impl.getAccountByEmail;
export const createAccount = impl.createAccount;
export const createCharacter = impl.createCharacter;
export const getCharacterByAccount = impl.getCharacterByAccount;
export const getCharacter = impl.getCharacter;
export const getInventory = impl.getInventory;
export const saveInventory = impl.saveInventory;
export const saveCharacter = impl.saveCharacter;
export const getGatherCooldowns = impl.getGatherCooldowns;
export const setGatherCooldown = impl.setGatherCooldown;
export const addChat = impl.addChat;
export const getChat = impl.getChat;
export const saveBattleLog = impl.saveBattleLog;
export const getBattleLogs = impl.getBattleLogs;
export const getMail = impl.getMail;
export const sendMail = impl.sendMail;
export const markMailRead = impl.markMailRead;
export const getTopCharacters = impl.getTopCharacters;
export const getCharacterByName = impl.getCharacterByName;
export const getQuests = impl.getQuests;
export const acceptQuest = impl.acceptQuest;
export const completeQuest = impl.completeQuest;
