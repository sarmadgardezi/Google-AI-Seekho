import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export async function POST(req: Request) {
    try {
        const { name, details, phone, status } = await req.json();

        const result = await query(
            'INSERT INTO leads (name, details, phone, status) VALUES (?, ?, ?, ?)',
            [name, details, phone, status || 'new']
        );

        return NextResponse.json({ success: true, id: (result as any).insertId });
    } catch (error) {
        console.error('Error saving lead:', error);
        return NextResponse.json({ success: false, error: 'Failed to save lead' }, { status: 500 });
    }
}

export async function GET() {
    try {
        const results = await query('SELECT * FROM leads ORDER BY created_at DESC');
        return NextResponse.json(results);
    } catch (error) {
        console.error('Error fetching leads:', error);
        return NextResponse.json({ success: false, error: 'Failed to fetch leads' }, { status: 500 });
    }
}
