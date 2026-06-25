const { getClient } = require('./_supabase');

exports.handler = async (event) => {
    if (event.httpMethod !== 'POST') {
        return { statusCode: 405, body: 'Method Not Allowed' };
    }

    try {
        const body = JSON.parse(event.body || '{}');
        const {
            student_name, student_number, student_email,
            course_year, fulfillment, delivery_address, cart_items
        } = body;

        if (!student_name || !student_number || !student_email) {
            return { statusCode: 400, body: JSON.stringify({ error: 'Name, student number, and email are required.' }) };
        }
        if (!Array.isArray(cart_items) || cart_items.length === 0) {
            return { statusCode: 400, body: JSON.stringify({ error: 'Cart is empty.' }) };
        }
        if (fulfillment === 'delivery' && !delivery_address) {
            return { statusCode: 400, body: JSON.stringify({ error: 'Delivery address is required for delivery orders.' }) };
        }

        const supabase = getClient();

        const { data: orderId, error } = await supabase.rpc('place_order', {
            p_student_name: student_name,
            p_student_number: student_number,
            p_student_email: student_email,
            p_course_year: course_year || null,
            p_fulfillment: fulfillment || 'pickup',
            p_delivery_address: delivery_address || null,
            p_cart_items: cart_items.map(i => ({ product_id: i.product_id, quantity: i.quantity }))
        });

        if (error) throw error;

        return {
            statusCode: 200,
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ order_id: orderId })
        };
    } catch (err) {
        return {
            statusCode: 400,
            body: JSON.stringify({ error: err.message })
        };
    }
};
