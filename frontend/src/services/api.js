import { auth } from "../config/firebase";

const BASE_URL = "http://localhost:5000";

export const apiRequest = async (endpoint, method = "GET", body = null) => {
    const user = auth.currentUser;
    const token = user ? await user.getIdToken() : null;

    const res = await fetch(`${BASE_URL}${endpoint}`, {
        method,
        headers: {
            "Content-Type": "application/json",
            ...(token && { Authorization: `Bearer ${token}` })
        },
        body: body ? JSON.stringify(body) : null
    });

    if (!res.ok) {
        throw new Error("API request failed");
    }

    return res.json();
};