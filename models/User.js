const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  password: { type: String, required: true },
});

// Static method to validate credentials
userSchema.statics.validateCredentials = async function(username, password) {
  if (!username || !password) {
    return { valid: false, error: 'All fields are required' };
  }
  return { valid: true };
};

// Static method to check if user exists
userSchema.statics.userExists = async function(username) {
  const user = await this.findOne({ username });
  return !!user;
};

// Static method to hash password
userSchema.statics.hashPassword = async function(password) {
  return await bcrypt.hash(password, 10);
};

// Instance method to compare password
userSchema.methods.comparePassword = async function(password) {
  return await bcrypt.compare(password, this.password);
};

module.exports = mongoose.model('User', userSchema);