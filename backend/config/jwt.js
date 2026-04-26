module.exports = {
  secret: process.env.JWT_SECRET || 'kanban-secret-key-2024',
  expiresIn: '24h'
};