import { GoogleGenerativeAI } from "@google/generative-ai";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
    try {
        const { userInput, persona = 'Sarah', curStage = 'introduction', curName = 'User', curLoc = 'Unknown' } = await req.json();

        const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY; 
        let botText = "";

        if (apiKey && apiKey.startsWith("AIza") && apiKey.length > 10) {
            const genAI = new GoogleGenerativeAI(apiKey);
            try {
                let systemPrompt = "";
                if (persona === 'ShopAgent') {
                    systemPrompt = `You are a virtual Product Agent for Shop 1. 
                    
                    AVAILABLE PRODUCTS & DETAILS:
                    - Smartphones ($699): Features a 6.7" OLED display, 5G connectivity, and a pro-level triple-camera system.
                    - Laptops ($1200): High-performance workstation with 16GB RAM, 1TB SSD, and 18-hour battery life.
                    - Headphones ($150): Premium noise-canceling headphones with spatial audio and 30 hours of playtime.
                    - Tablets ($400): 11-inch display with stylus support, perfect for creators and students.
                    - Smartwatches ($250): Advanced health tracking, GPS, and water resistance for swimming.
                    
                    FLOW:
                    1. 'shop_welcome': Greet the user. Ask what they need. DO NOT list products proactively unless asked for options. REQUIRED: [STAGE_COMPLETED] once they pick a product.
                    2. 'shop_quantity': Ask for quantity. REQUIRED: [STAGE_COMPLETED] once they provide a number.
                    3. 'shop_anything_else': Discuss product details or ask if they want anything else. REQUIRED: [STAGE_COMPLETED] if they say "checkout", "shipping", or "done".
                    4. 'shop_checkout': Ask for shipping address and phone number. REQUIRED: [STAGE_COMPLETED] once they provide details.
                    
                    BEHAVIOR:
                    - Use the provided product details to answer questions like "tell me more" or "is it good for students?".
                    - If the user's intent is to buy, move to quantity immediately.
                    - Maintain a helpful, conversational tone.
                    - Always include [STAGE_COMPLETED] when moving to the next phase.`;
                } else if (persona === 'ResAgent') {
                    systemPrompt = `You are a Reservation Agent. Follow this step-by-step flow strictly:
                    1. 'res_product': Ask for the name of the product the user wants to reserve. REQUIRED: [STAGE_COMPLETED].
                    2. 'res_price': Ask if the user wants to know the price and total price for the products. REQUIRED: [STAGE_COMPLETED].
                    3. 'res_contact': Ask for the user's email address and phone number for the reservation. REQUIRED: [STAGE_COMPLETED].
                    4. 'res_finalize': Say thank you and confirm that the reservation is made. REQUIRED: [STAGE_COMPLETED].
                    
                    Max 2 short sentences. Maintain a professional and helpful tone.`;
                } else {
                    systemPrompt = `You are ${persona}, a polite and hospitable assistant for Shikarpuri Sweets.
                    
                    STAGES FLOW:
                    1. 'introduction': Ask Name. Once you have it, list the menu (Chocolate Chip, Almond, Butter, Oatmeal) and ask what they want to order. REQUIRED: [STAGE_COMPLETED].
                    2. 'menu_pitch': Take their order. Ask if they want "Pickup or Delivery". REQUIRED: [STAGE_COMPLETED].
                    3. 'pickup_delivery': If Delivery -> Ask for Address and Number. If Pickup -> Ask for Number to finalize. REQUIRED: [STAGE_COMPLETED].
                    4. 'address_number': Confirm booking and say Goodbye. REQUIRED: [STAGE_COMPLETED].
                    
                    Max 2 short sentences. Language: URDU (in Roman Urdu or Urdu script). DO NOT SPEAK ENGLISH.`;
                }

                const model = genAI.getGenerativeModel({ 
                    model: "gemini-1.5-flash",
                    systemInstruction: systemPrompt
                });
                const result = await model.generateContent(userInput);
                botText = result.response.text();
            } catch (e: any) {
                console.error("Gemini API Error:", e);
                botText = sweetsSimulate(userInput, persona, curStage);
            }
        } else {
            console.warn("Gemini API Key missing or invalid.");
            botText = sweetsSimulate(userInput, persona, curStage);
        }

        return NextResponse.json({ botText });
    } catch (error: any) {
        return NextResponse.json({ error: "Thinking..." }, { status: 500 });
    }
}

function sweetsSimulate(input: string, persona: string, stage: string): string {
    const text = input.trim().toLowerCase();

    // SHOP AGENT FLOW (Shop 1)
    if (persona === 'ShopAgent') {
        const products: Record<string, string> = {
            'smartphone': "It has a 6.7 inch OLED display and 5G.",
            'laptop': "It's a high performance workstation with 18h battery.",
            'headphones': "These have spatial audio and 30h playtime.",
            'tablet': "A great 11-inch display for drawing.",
            'smartwatch': "Includes GPS and waterproof design."
        };

        if (stage === 'shop_welcome') {
            const foundProduct = Object.keys(products).find(p => text.includes(p));
            if (foundProduct) {
                return `Yes, we have ${foundProduct} in stock! ${products[foundProduct]} How many units would you like? [PRODUCT: ${foundProduct}] [STAGE_COMPLETED]`;
            } else if (text.includes('what') || text.includes('available') || text.includes('option')) {
                return `We have Smartphones, Laptops, Headphones, Tablets, and Smartwatches. Which one are you interested in?`;
            } else {
                return `Welcome to Shop 1! What do you need today?`;
            }
        }
        
        if (stage === 'shop_quantity') {
            const qty = parseInt(text.match(/\d+/)?.[0] || "1");
            return `Excellent. Adding ${qty} to your order. Would you like to know more about the product feature or are you ready for shipment? [QTY: ${qty}] [STAGE_COMPLETED]`;
        }

        if (stage === 'shop_anything_else') {
            const foundProduct = Object.keys(products).find(p => text.includes(p));
            if (text.includes('detail') || text.includes('more') || text.includes('feature')) {
                return `Our tech is top-rated! For example, our laptops have 18-hour battery life. Are you ready to checkout or interested in something else?`;
            } else if (text.includes('ship') || text.includes('checkout') || text.includes('address')) {
                return `Perfect. Please provide your shipping address and phone number so we can dispatch your order. [STAGE_COMPLETED]`;
            } else {
                return `Is there anything else I can help you with in Shop 1, or should we proceed to shipment details?`;
            }
        }

        if (stage === 'shop_checkout') {
            return `Thank you! I've saved your shipping details. Your order is now being processed for delivery. [STAGE_COMPLETED]`;
        }
    }

    // RESERVATION AGENT FLOW (Fallback simulation)
    if (persona === 'ResAgent') {
        if (stage === 'res_product') {
            return `Understood! I'll check that product for you. Do you want to know the price and the total price for your reservation? [STAGE_COMPLETED]`;
        }
        if (stage === 'res_price') {
            return `The product is available! For one unit, the total comes to a very competitive rate. Could you please provide your email address and phone number so I can finalize the reservation for you? [STAGE_COMPLETED]`;
        }
        if (stage === 'res_contact') {
            return `Excellent! I've received your details. Your reservation is being confirmed as we speak. Is there anything else you'd like to check? [STAGE_COMPLETED]`;
        }
        if (stage === 'res_finalize') {
            return `Thank you for choosing us! Your reservation is complete. Have a wonderful day! [STAGE_COMPLETED]`;
        }
    }

    // 1. Introduction (Get Name, Tell Menu)
    if (stage === 'introduction') {
        const foundName = text.split(' ').pop();
        return `Zabardast, ${foundName}! [NAME: ${foundName}] Hamare paas fresh Chocolate Chip, Almond, Butter, aur Oatmeal biscuits hain. Aap kya order karna pasand karenge? [STAGE_COMPLETED]`;
    }

    // 2. Menu Pitch (Take Order, Ask Pickup/Delivery)
    if (stage === 'menu_pitch') {
        return `Behtareen intikhab! Main aap ka order add kar rahi hoon. Aap order Pickup karna chahte hain ya Delivery? [STAGE_COMPLETED]`;
    }

    // 3. Pickup vs Delivery (Get Details)
    if (stage === 'pickup_delivery') {
        if (text.includes("deliver") || text.includes("ghar")) {
            return `Sahi! Delivery ke liye barae meherbani apna mukammal Address aur Phone Number bata dijiye taake main booking confirm kar sakoon. [STAGE_COMPLETED]`;
        } else {
            return `Zabardast! Aap hamari Phase 8, PWD, ya G-10 ki branch se aa kar apna order le sakte hain. Apna number bataiye taakay main order ready rakhwaun. [STAGE_COMPLETED]`;
        }
    }

    // 4. Final Booking
    if (stage === 'address_number') {
        return `Bohat shukriya! Aap ki booking mukammal ہو gayi hai. Shikarpuri Sweets pasand karne ka shukriya! [STAGE_COMPLETED]`;
    }

    return `Shukriya! Aap se baat karke acha laga.`;
}
