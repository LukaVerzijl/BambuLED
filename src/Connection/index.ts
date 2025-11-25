import * as mqtt from 'mqtt';

export class BambuConnect {
    private client: mqtt.MqttClient | null = null;
    private readonly host: string;
    private sequenceId: number = 0;

    constructor(
        private serial: string,
        private userId: string,      // This should be your USER_ID from the API
        private accessToken: string, // This should be your ACCESS_TOKEN
        region: string = "us"
    ) {
        this.host = `mqtts://${region}.mqtt.bambulab.com`;
    }

    public connect(): void {
        const options: mqtt.IClientOptions = {
            // CRITICAL FIX: Username must be prefixed with "u_"
            username: `u_${this.userId}`,
            // Password is the full access token
            password: this.accessToken,
            port: 8883,
            protocol: "mqtts",
            // Random client ID to avoid conflicts
            clientId: `bambu-client-${Math.random().toString(16).substr(2, 8)}`,
            // Keep TLS enabled
            rejectUnauthorized: true,
            // Keep alive
            keepalive: 60,
            // Clean session
            clean: true,
            // MQTT protocol version
            protocolVersion: 4, // MQTT 3.1.1
        };

        console.log(`Connecting to ${this.host}...`);
        console.log(`Username: u_${this.userId}`);
        console.log(`Serial: ${this.serial}`);

        this.client = mqtt.connect(this.host, options);

        // --- SUCCESS HANDLER ---
        this.client.on("connect", () => {
            console.log("✅ Connected to Bambu Cloud");
            this.subscribe();
            this.requestStatusPush();
        });

        // --- ERROR HANDLERS ---
        this.client.on("error", (err) => {
            console.error("❌ Connection Error:", err.message);
            this.client?.end();
        });

        this.client.on("offline", () => {
            console.log("⚠️  Client is offline");
        });

        this.client.on("close", () => {
            console.log("🔌 Connection closed");
        });

        // --- MESSAGE HANDLER ---
        this.client.on("message", (topic, message) => {
            this.handleMessage(message);
        });
    }

    public subscribe(): void {
        if (!this.client) return;

        const topic = `device/${this.serial}/report`;

        this.client.subscribe(topic, { qos: 0 }, (err) => {
            if (!err) {
                console.log(`📡 Subscribed to: ${topic}`);
            } else {
                console.error("Subscription failed", err);
            }
        });
    }

    private requestStatusPush(): void {
        if (!this.client) return;

        console.log("REQUEST: Asking printer to push status...");

        const topic = `device/${this.serial}/request`;
        const payload = {
            pushing: {
                sequence_id: String(this.sequenceId++),
                command: "pushall"
            }
        };

        this.client.publish(topic, JSON.stringify(payload), { qos: 0 }, (err) => {
            if (err) {
                console.error("Failed to publish pushall request:", err);
            }
        });
    }

    private handleMessage(message: Buffer): void {
        try {
            // Convert buffer to string, then parse JSON
            const payload = JSON.parse(message.toString()) as BambuData;

            // Only display if it contains print data
            if (payload.print) {
                this.displayStatus(payload.print);
            }
        } catch (error) {
            // Bambu sends some messages that aren't JSON or are different formats
            // It's safe to ignore them usually
        }
    }

    private displayStatus(data: any): void {
        console.log('--- BAMBU P1S STATUS ---');
        // We use || '...' to handle the initial milliseconds before data arrives
        console.log(`Job Name:    ${data.subtask_name || 'N/A'}`);
        console.log(`Status:      ${data.gcode_state || 'Loading...'}`);
        console.log(`Progress:    ${data.mc_percent ?? 0}%`);
        console.log(`Nozzle:      ${data.nozzle_temper ?? 0}°C`);
        console.log(`Bed:         ${data.bed_temper ?? 0}°C`);
        console.log(`Speed Lvl:   ${data.spd_lvl ?? '?'}`);
        console.log('------------------------');
        console.log(`Last Update: ${new Date().toLocaleTimeString()}`);
    }

    public disconnect(): void {
        if (this.client) {
            this.client.end();
            this.client = null;
            console.log("Disconnected from Bambu Cloud");
        }
    }
}
