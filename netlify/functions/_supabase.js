const { createClient } = require('@supabase/supabase-js');

// SERVICE ROLE key — only ever used server-side inside Netlify Functions.
// Set these in Netlify: Site settings > Environment variables.
function getClient() {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) {
        throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.');
    }
    return createClient(url, key);
}

module.exports = { getClient };
