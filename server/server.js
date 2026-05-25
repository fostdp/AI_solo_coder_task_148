const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');
const scheduler = require('./scheduler');

const membersRoutes = require('./routes/members');
const medicationsRoutes = require('./routes/medications');
const recordsRoutes = require('./routes/records');
const remindersRoutes = require('./routes/reminders');
const pillboxRoutes = require('./routes/pillbox');
const prescriptionsRoutes = require('./routes/prescriptions');
const inventoryRoutes = require('./routes/inventory');
const familyRoutes = require('./routes/family');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '../client')));

app.use('/api/members', membersRoutes);
app.use('/api/medications', medicationsRoutes);
app.use('/api/records', recordsRoutes);
app.use('/api/reminders', remindersRoutes);
app.use('/api/pillbox', pillboxRoutes);
app.use('/api/prescriptions', prescriptionsRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/family', familyRoutes);

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/index.html'));
});

app.get('/pillbox', (req, res) => {
  res.sendFile(path.join(__dirname, '../client/pillbox.html'));
});

async function startServer() {
  try {
    await db.init();
    scheduler.start();
    
    app.listen(PORT, () => {
      console.log(`\n==================================================`);
      console.log(`家庭用药智能提醒系统已启动`);
      console.log(`服务器运行在: http://localhost:${PORT}`);
      console.log(`药盒模拟器: http://localhost:${PORT}/pillbox`);
      console.log(`==================================================\n`);
    });
  } catch (err) {
    console.error('启动失败:', err);
    process.exit(1);
  }
}

startServer();
