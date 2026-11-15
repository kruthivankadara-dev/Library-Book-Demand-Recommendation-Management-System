
require('dotenv').config();

const BASE_URL = 'http://localhost:5000/api';

// Generate a unique ISBN-13 for every test execution
function generateUniqueISBN() {
    const timestamp = Date.now().toString().slice(-9);
    const body = '978' + timestamp;

    let sum = 0;

    for (let i = 0; i < 12; i++) {
        sum += Number(body[i]) * (i % 2 === 0 ? 1 : 3);
    }

    const checkDigit = (10 - (sum % 10)) % 10;

    return body + checkDigit;
}

async function runTests() {
    let passed = 0;
    let failed = 0;

    console.log('\n========== ADD BOOK TESTS ==========\n');

    try {
        // ADMIN LOGIN
        const loginResponse = await fetch(`${BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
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

        // Generate a unique book
        const testISBN = generateUniqueISBN();

        console.log('\nGenerated ISBN:', testISBN);

        // ADD BOOK
        const bookResponse = await fetch(`${BASE_URL}/books`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({
                isbn: testISBN,
                title: 'Automated Test Book ' + testISBN,
                author: 'Test Author',
                category: 'Programming',
                publisher: 'Test Publications',
                publication_year: 2024,
                description: 'Test record for verifying book insertion.',
                language: 'English'
            })
        });

        const bookData = await bookResponse.json();

        console.log('\nTEST 2: Add a new book');
        console.log('HTTP Status:', bookResponse.status);
        console.log('Response:', bookData);

        if (bookResponse.status === 201) {
            console.log('PASS: Book added successfully.');
            passed++;
        } else {
            console.log('FAIL: Book could not be added.');
            failed++;
        }

        // Verify only if insertion succeeded
        if (bookResponse.status === 201) {
            const catalogueResponse = await fetch(`${BASE_URL}/books`);
            const catalogueData = await catalogueResponse.json();

            const books = Array.isArray(catalogueData)
                ? catalogueData
                : catalogueData.books || [];

            const found = books.some(
                book => String(book.isbn) === testISBN
            );

            console.log('\nTEST 3: Verify book in catalogue');

            if (catalogueResponse.ok && found) {
                console.log('PASS: New book appears in catalogue.');
                passed++;
            } else {
                console.log('FAIL: New book not found in catalogue.');
                failed++;
            }
        } else {
            console.log('\nTEST 3: Skipped because insertion failed.');
        }

    } catch (error) {
        console.error('\nTEST ERROR:', error.message);
        failed++;
    }

    console.log('\n========== FINAL ADD BOOK RESULT ==========');
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Total: ${passed + failed}`);

    if (failed > 0) {
        process.exitCode = 1;
    }
}

runTests();
