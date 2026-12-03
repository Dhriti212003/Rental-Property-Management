import { useEffect, useState } from "react";
import api from "./services/api";

function App() {
    const [message, setMessage] = useState("Connecting to backend...");

    useEffect(() => {
        const checkBackend = async () => {
            try {
                const response = await api.get("/health");

                setMessage(response.data.message);
            } catch (error) {
                console.error("Backend connection failed:", error);
                setMessage("Unable to connect to backend");
            }
        };

        checkBackend();
    }, []);

    return (
        <div>
            <h1>Property Rental Management SaaS</h1>
            <p>Backend status: {message}</p>
        </div>
    );
}

export default App;