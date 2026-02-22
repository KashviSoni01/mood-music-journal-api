import prisma from "../lib/prisma.js"
import bcrypt from 'bcrypt'
import validator from 'validator'
import "dotenv/config";
import jwt from "jsonwebtoken";

async function createUser(req, res) {
    const email = req.body.email;
    const password = req.body.password;

    if (!email || !password) {
        return res.status(400).json({
            message: "Email and password are required"
        })
    }
    if (!validator.isEmail(email)) {
        return res.status(400).json({
            message: "Invalid email format"
        })
    }
    try {
        const existingUser = await prisma.user.findUnique({
            where: { email }
        });

        if (existingUser) {
            return res.status(403).json({
                message: "User already exists"
            })
        }
        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await prisma.user.create({
            data: {
                email,
                password: hashedPassword
            }
        });

        const token = jwt.sign(
            { userId: user.id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.status(201).json({
            message: "User registered successfully",
            token
        });


    } catch (e) {
        return res.status(500).json({
            message: e.message
        })
    }

}

async function login(req, res) {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({
            message: "Email and password are required"
        });
    }

    if (!validator.isEmail(email)) {
        return res.status(400).json({
            message: "Invalid email format"
        });
    }

    try {
        const existingUser = await prisma.user.findUnique({
            where: { email }
        });

        if (!existingUser) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        const isPasswordValid = await bcrypt.compare(
            password,
            existingUser.password
        );

        if (!isPasswordValid) {
            return res.status(401).json({ message: "Invalid credentials" });
        }

        const token = jwt.sign(
            { userId: existingUser.id },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        return res.status(200).json({
            message: "Login successful",
            token
        });

    } catch (e) {
        console.log(e);
        return res.status(500).json({
            message: e.message
        });
    }
}


export  {createUser, login};