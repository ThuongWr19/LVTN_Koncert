import express from 'express';
const app = express();

const role = (allowedRoles) => {
    return async (req, res, next) => {
        console.log("role middleware executed!");
        next();
    }
}

const verifyAdminOrOrganizer = async (req, res, next) => {
    console.log("verifyAdminOrOrganizer executed!");
    if (req.user && req.user.role === "admin") return next();
    return role(["owner", "manager"])(req, res, next);
}

app.get('/test', (req, res, next) => {
    req.user = { role: 'owner' };
    next();
}, verifyAdminOrOrganizer, (req, res) => {
    res.send("Success");
});

app.listen(4000, () => console.log('Listening on 4000'));
