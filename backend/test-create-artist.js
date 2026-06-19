async function test() {
    try {
        // Login as owner
        const loginRes = await fetch('http://localhost:5001/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'owner@gmail.com',
                password: 'password123'
            })
        });
        const loginData = await loginRes.json();
        const token = loginData.data.accessToken;

        // Try creating an artist
        const res = await fetch('http://localhost:5001/api/artists', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                name: 'Test New Artist API ' + Date.now(),
                description: ''
            })
        });
        const data = await res.json();
        console.log("Status:", res.status);
        console.log("Success:", data);
    } catch (e) {
        console.error("Error:", e.message);
    }
}

test();
