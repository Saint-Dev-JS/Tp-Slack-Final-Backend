const User = require('../models/User');

const userRepository = {
  create: (data) => User.create(data),
  findById: (id) => User.findById(id),
  findByEmail: (email) => User.findOne({ email: email.toLowerCase() }),
  findByEmailWithPassword: (email) => User.findOne({ email: email.toLowerCase() }).select('+password'),
  findByVerificationToken: (token) =>
    User.findOne({ verificationToken: token }).select('+verificationToken +verificationTokenExpires'),
  updateById: (id, data) => User.findByIdAndUpdate(id, data, { new: true, runValidators: true }),
};

module.exports = userRepository;
