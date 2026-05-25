const http = require('http');

async function run() {
  console.log('Testing APIs...');
  
  const url = 'http://localhost:3000/api/prescriptions/samples/list';
  
  http.get(url, (res) => {
    let data = '';
    res.on('data', chunk => {
      data += chunk;
    });
    res.on('end', () => {
      console.log('Response length:', data.length);
      try {
        const json = JSON.parse(data);
        console.log('Success! Samples count:', Object.keys(json.data).length);
      } catch(e) {
        console.log('First 200 chars:', data.substring(0, 200));
      }
    });
  }).on('error', (e) => {
    console.log('Error:', e.message);
  });
}

run();
