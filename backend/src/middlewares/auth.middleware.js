import jwt from "jsonwebtoken";
import User from "../models/user.modals.js";

export const protectRoute = async (req,res,next)=>{
    try{
        const token = req.cookies.jwt;
        if(!token){
            return res.status(401).json({message:"Unauthorized"});
        }
        const decodedToken = jwt.verify(token,process.env.JWT_SECRET);
        const user = await User.findById(decodedToken.id);
        if(!user){
            return res.status(401).json({message:"Unauthorized"});
        }
        req.user = user;
        next();
    }
    catch(error){
        console.log("Error in protectRoute:", error.message);
        res.status(500).json({message:"Internal server error"});
    }
}