
require('dotenv').config();

const BASE_URL = 'http://localhost:5000/api';

// Generate a unique email for every test execution
const uniqueId = Date.now();

const TEST_MEMBER = {
    full_name: `Automated Test Member ${uniqueId}`,
    email: `testmember${uniqueId}@example.com`,
    department: 'Computer Science'
};

async function runTests() {
    let passed = 0;
    let failed = 0;

    console.log('\n========== ADD MEMBER TESTS ==========\n');

    try {
        // TEST 1: ADMIN LOGIN
        const loginResponse = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                email: process.env.ADMIN_EMAIL,
                password: process.env.ADMIN_PASSWORD
            })
        });

        const loginData = await loginResponse.json();

        if (!loginResponse.ok || !loginData.token) {
            throw new Error('ADMIN login failed.');
        }

        const token = loginData.token;

        console.log('TEST 1: ADMIN login');
        console.log('PASS');
        passed++;

        // TEST 2: ADD NEW MEMBER
        const memberResponse = await fetch(`${BASE_URL}/members`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify(TEST_MEMBER)
        });

        const memberData = await memberResponse.json();

        console.log('\nTEST 2: Add new member');
        console.log('HTTP Status:', memberResponse.status);
        console.log('Response:', memberData);

        if (memberResponse.status === 201) {
            console.log('PASS: Member added successfully.');
            passed++;
        } else {
            console.log('FAIL: Member could not be added.');
            failed++;
        }

        // TEST 3: VERIFY MEMBER IN LIST
        if (memberResponse.status === 201) {
            const listResponse = await fetch(`${BASE_URL}/members`, {
                headers: {
                    Authorization: `Bearer ${token}`
                }
            });

            const listData = await listResponse.json();

            const members = Array.isArray(listData)
                ? listData
                : listData.members || [];

            const found = members.some(
                member => member.email === TEST_MEMBER.email
            );

            console.log('\nTEST 3: Verify member in member list');

            if (listResponse.ok && found) {
                console.log('PASS: New member appears in member list.');
                passed++;
            } else {
                console.log('FAIL: New member not found.');
                failed++;
            }

            // TEST 4: DUPLICATE MEMBER
            const duplicateResponse = await fetch(`${BASE_URL}/members`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify(TEST_MEMBER)
            });

            console.log('\nTEST 4: Duplicate member registration');
            console.log('HTTP Status:', duplicateResponse.status);

            if (duplicateResponse.status === 409) {
                console.log('PASS: Duplicate member correctly rejected.');
                passed++;
            } else {
                console.log('FAIL: Duplicate member was not rejected.');
                failed++;
            }
        } else {
            console.log('\nTEST 3 and TEST 4 skipped because member creation failed.');
        }

    } catch (error) {
        console.error('\nTEST ERROR:', error.message);
        failed++;
    }

    console.log('\n========== FINAL ADD MEMBER RESULT ==========');
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Total: ${passed + failed}`);

    if (failed > 0) {
        process.exitCode = 1;
    }
}

runTests();
