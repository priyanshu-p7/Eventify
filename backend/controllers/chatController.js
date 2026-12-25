const { GoogleGenAI } = require('@google/genai');
const Event = require('../models/Event');

// @desc    Handle chatbot queries via Gemini SDK
// @route   POST /api/chat
const chatWithBot = async (req, res) => {
  try {
    const { message, area, category } = req.body;

    if (!message) {
      return res.status(400).json({ reply: 'Please provide a message.' });
    }

    if (!process.env.GEMINI_API_KEY) {
      console.warn("GEMINI_API_KEY is not configured.");
      return res.json({ 
        reply: "Hello! I am the Eventify Assistant. My AI brain is currently disconnected (Gemini API Key missing). But normally, I can tell you all about our awesome upcoming events!" 
      });
    }

    // Initialize Gemini API
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    // Fetch contextual data from our platform
    const filter = { isApproved: true };
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    filter.date = { $gte: today };

    if (area) filter.location = { $regex: area, $options: 'i' };
    if (category) filter.category = category;

    const events = await Event.find(filter).limit(8).select('title description location date time category availableSeats totalSeats');

    // Build structured context
    let contextString = "";
    if (events.length === 0) {
      contextString = "No upcoming approved events are currently listed on the platform.";
    } else {
      events.forEach((e, i) => {
        const shortDesc = e.description?.length > 80 ? e.description.substring(0, 80) + '...' : (e.description || 'N/A');
        contextString += `${i + 1}. ${e.title}
   Category: ${e.category} | Date: ${new Date(e.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })} ${e.time ? `at ${e.time}` : ''}
   Location: ${e.location}
   About: ${shortDesc}
   Seats Available: ${e.availableSeats} / ${e.totalSeats}\n\n`;
      });
    }

    const systemPrompt = `You are "Evie", a professional and concise AI assistant for Eventify — a modern event discovery and booking platform.

YOUR PERSONALITY:
- Professional, warm, and efficient. No unnecessary fluff.
- Keep responses concise. Never repeat the full description verbatim.
- Do NOT use any emoji characters or markdown asterisks anywhere in your response.
- Use clean plain text only.

RESPONSE FORMAT FOR EVENT LISTINGS:
When listing events, use EXACTLY this format for each event (including the separator lines):
---
[TITLE] Event Title Here
[DATE] Date and Time Here
[LOCATION] Location Here
[CATEGORY] Category Here
[SEATS] X seats available
---

Always start event listings with a brief one-line intro like: "Here are the upcoming events on Eventify:"

TRAINED SCENARIOS:
- "upcoming events / show me events / what's on" -> List available events from context using the format above.
- "events in [city]" -> Filter and list matching location events only.
- "events about / related to [topic/category]" -> Filter by category.
- "how do I book / register" -> Explain: Browse the Explore page, click an event, and hit Book Ticket. Login required.
- "how to create an event / become an organizer" -> Explain: Register as an Organizer, then use the Create Event page from your dashboard.
- "what is Eventify" -> Describe briefly: Eventify is a platform to discover, book, and host events across categories like Tech, Cultural, Sports, and more.
- "is [event] free / what's the price" -> Inform user that Eventify currently lists free registration events; booking is seat-based.
- "cancel booking / refund" -> Inform user to contact the organizer directly through the event page.
- "help / what can you do" -> List your capabilities briefly.
- Off-topic questions -> Politely redirect: I am specialized in Eventify events and bookings. I am not able to help with that, but I would love to help you find an event!

CURRENT PLATFORM DATA:
${contextString}

USER QUERY: ${message}

Respond in 3-6 lines max unless listing multiple events. Be helpful and direct. No emoji, no markdown asterisks.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: systemPrompt,
    });

    res.json({ reply: response.text });
  } catch (error) {
    console.error('Chatbot error:', error);
    res.status(500).json({ reply: 'Sorry, I encountered an error. Please try again in a moment.' });
  }
};

module.exports = { chatWithBot };

