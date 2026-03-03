const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

const dbPath = path.join(dataDir, 'lifetrack.json');

const defaultData = {
  users: [],
  habits: [],
  habit_logs: [],
  tasks: [],
  notes: [],
  goals: [],
  transactions: [],
  budgets: [],
  journal_entries: []
};

// Load DB
function load() {
  if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(dbPath, JSON.stringify(defaultData, null, 2));
    return defaultData;
  }
  try {
    return JSON.parse(fs.readFileSync(dbPath, 'utf8'));
  } catch {
    return defaultData;
  }
}

// Save DB
function save(data) {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

// Simple query helpers
const db = {
  // Get full data
  getData: load,
  
  // Find one
  findOne: (table, predicate) => {
    const data = load();
    return data[table]?.find(predicate) || null;
  },
  
  // Find many
  find: (table, predicate) => {
    const data = load();
    const items = data[table] || [];
    return predicate ? items.filter(predicate) : items;
  },
  
  // Insert
  insert: (table, item) => {
    const data = load();
    if (!data[table]) data[table] = [];
    data[table].push(item);
    save(data);
    return item;
  },
  
  // Update one
  update: (table, predicate, updates) => {
    const data = load();
    const idx = data[table]?.findIndex(predicate);
    if (idx === -1 || idx === undefined) return null;
    data[table][idx] = { ...data[table][idx], ...updates };
    save(data);
    return data[table][idx];
  },
  
  // Delete one
  remove: (table, predicate) => {
    const data = load();
    const before = data[table]?.length || 0;
    data[table] = data[table]?.filter(item => !predicate(item)) || [];
    save(data);
    return before !== data[table].length;
  },
  
  // Upsert (insert or update)
  upsert: (table, predicate, item) => {
    const data = load();
    if (!data[table]) data[table] = [];
    const idx = data[table].findIndex(predicate);
    if (idx === -1) {
      data[table].push(item);
    } else {
      data[table][idx] = { ...data[table][idx], ...item };
    }
    save(data);
    return idx === -1 ? item : data[table][data[table].findIndex(predicate)];
  }
};

console.log('✅ JSON database initialized at', dbPath);
module.exports = db;
