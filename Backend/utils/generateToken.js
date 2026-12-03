const jwt = require("jsonwebtoken");

function generateToken(userId,role) {
    return jwt.sign(
    { id: userId, role: role },
    process.env.JWT_SECRET,
    { expiresIn: '5d' }
    )
}
module.exports = generateToken;