// Pack text for Week 15. Option text and ids only. Scores and best answers are in the server key.
export const SETTINGS = {
 "title": "Week 15 lead desk shift"
};
export const STAGES = [
 {
  "id": "setup",
  "label": "Setup"
 },
 {
  "id": "capture",
  "label": "Capture"
 },
 {
  "id": "day1",
  "label": "Day 1"
 },
 {
  "id": "day3",
  "label": "Day 3"
 }
];
export const CLOCKS = {
 "setup": "Mon 11 Jan, 08:45 WAT",
 "capture": "Mon 11 Jan, 08:45 WAT",
 "day1": "Mon 11 Jan, 09:00 WAT",
 "day3": "Wed 13 Jan, 08:30 WAT"
};
export const BRIEF = {
 "paras": [
  "It is Monday 11 January 2027. You are Tola, the lead desk assistant at Eko Sunline Solar, a solar and inverter installer in Lagos. Nine enquiries arrived this morning."
 ],
 "parts": [
  [
   "Setup",
   "set the tracker fields."
  ],
  [
   "Capture",
   "record and qualify each lead."
  ],
  [
   "Day 1",
   "send the first reply."
  ],
  [
   "Day 3",
   "act on the replies and book appointments."
  ]
 ],
 "lead": "Your shift has four parts.",
 "after": "The client rules are in the Reference tab. When you press Continue, that part is saved and locked."
};
export const LISTS = {
 "source": [
  "Web form",
  "WhatsApp",
  "Phone call",
  "Event sign up sheet",
  "Referral",
  "Walk in",
  "Instagram message"
 ],
 "channel": [
  "WhatsApp",
  "Phone call",
  "Email",
  "Not stated"
 ],
 "location": [
  "Lagos State",
  "Ogun State",
  "Another state",
  "Not stated"
 ],
 "enquiry": [
  "Solar and inverter system",
  "Maintenance of another installer’s system",
  "Generator supply or repair"
 ],
 "urgency": [
  "Within 30 days",
  "31 to 90 days",
  "Beyond 90 days",
  "Not stated"
 ],
 "consent": [
  "Follow up on enquiry only",
  "Promotions allowed",
  "Not recorded",
  "Withdrawn"
 ],
 "need": [
  "Yes",
  "No",
  "Unclear"
 ],
 "authority": [
  "Decision maker",
  "Decision maker agrees",
  "Influencer only",
  "Unknown"
 ],
 "budget": [
  "Stated",
  "Not stated"
 ],
 "priority": [
  "High",
  "Medium",
  "Low",
  "Nurture",
  "None"
 ],
 "status": [
  "New",
  "Attempted contact",
  "Connected",
  "In qualification",
  "Qualified",
  "Appointment booked",
  "Nurture",
  "Disqualified",
  "Closed won",
  "Closed lost"
 ],
 "reason": [
  "Outside service area",
  "Need not served",
  "Timeline beyond 90 days",
  "Asked not to be contacted",
  "No response after full cadence",
  "Not interested"
 ],
 "action": [
  "Send first reply",
  "Follow up",
  "Book appointment",
  "Hold appointment",
  "Check the record with the source team",
  "Nurture review",
  "None"
 ],
 "dayChannel": [
  "WhatsApp message",
  "WhatsApp template message",
  "Phone call",
  "Email"
 ]
};
export const SETUP = [
 {
  "id": "lead_id",
  "label": "Lead ID"
 },
 {
  "id": "date_time",
  "label": "Date and time"
 },
 {
  "id": "email",
  "label": "Email address"
 },
 {
  "id": "source",
  "label": "Source"
 },
 {
  "id": "name",
  "label": "Name"
 },
 {
  "id": "business",
  "label": "Business name"
 },
 {
  "id": "phone",
  "label": "Phone"
 },
 {
  "id": "national_id",
  "label": "National ID number"
 },
 {
  "id": "channel",
  "label": "Preferred channel"
 },
 {
  "id": "location",
  "label": "Location"
 },
 {
  "id": "alt_phone",
  "label": "Alternative phone number"
 },
 {
  "id": "enquiry",
  "label": "Enquiry"
 },
 {
  "id": "dob",
  "label": "Date of birth"
 },
 {
  "id": "urgency",
  "label": "Urgency"
 },
 {
  "id": "consent",
  "label": "Consent"
 },
 {
  "id": "job_title",
  "label": "Job title"
 },
 {
  "id": "owner",
  "label": "Owner"
 },
 {
  "id": "income",
  "label": "Monthly income"
 },
 {
  "id": "status",
  "label": "Status"
 },
 {
  "id": "social",
  "label": "Social media page"
 },
 {
  "id": "family_names",
  "label": "Family members’ names"
 },
 {
  "id": "next_action",
  "label": "Next action and date"
 },
 {
  "id": "referrer",
  "label": "Referrer’s name"
 },
 {
  "id": "bank_account",
  "label": "Bank account number"
 },
 {
  "id": "website",
  "label": "Website address"
 }
];
export const LEADS = {
 "L1": {
  "name": "Folake Adeyemi"
 },
 "L2": {
  "name": "Chidi Nwosu"
 },
 "L3": {
  "name": "H. Ibrahim"
 },
 "L4": {
  "name": "Tamuno Briggs"
 },
 "L5": {
  "name": "Emeka Obi"
 },
 "L6": {
  "name": "Segun Balogun"
 },
 "L7": {
  "name": "Kehinde Taylor"
 },
 "L8": {
  "name": "Ngozi Eze"
 }
};
export const CAPTURES = [
 {
  "id": "c1",
  "time": "08:05",
  "lead": "L1",
  "heading": "Web form",
  "lines": [
   [
    "Name",
    "Folake Adeyemi"
   ],
   [
    "Phone",
    "0803 555 0101"
   ],
   [
    "Email",
    "folake.adeyemi@example.com"
   ]
  ],
  "message": "I need an inverter and batteries for my bakery in Surulere, Lagos. The power supply is poor and my oven and freezers keep stopping. I want it installed within 4 weeks. My budget is about ₦2,000,000. I own the shop.",
  "after": [
   [
    "Best way to reach me",
    "WhatsApp"
   ],
   [
    "Ticked",
    "contact me about this enquiry on WhatsApp or by phone"
   ],
   [
    "Not ticked",
    "news and offers"
   ]
  ]
 },
 {
  "id": "c2",
  "time": "08:10",
  "lead": "L2",
  "heading": "WhatsApp message",
  "lines": [
   [
    "Number",
    "+234 803 555 0142"
   ],
   [
    "Profile name",
    "Chidi N."
   ]
  ],
  "message": "Good morning. I live in Yaba, Lagos. Light is very bad in my flat. How much is solar for a 2 bedroom flat? I rent the flat and the landlord must agree. I want it soon.",
  "after": [
   [
    "WhatsApp window",
    "open until Tue 08:10"
   ]
  ]
 },
 {
  "id": "c3",
  "time": "08:15",
  "lead": "L3",
  "heading": "Event sign up sheet, Ikeja trade fair, Saturday 9 January",
  "lines": [
   [
    "Name",
    "H. Ibrahim"
   ],
   [
    "Phone",
    "0803 555 01"
   ],
   [
    "Email",
    "blank"
   ],
   [
    "Business",
    "pharmacy, Ikeja"
   ],
   [
    "Interested in",
    "inverter for fridges"
   ],
   [
    "Best way to reach me",
    "blank"
   ],
   [
    "News and offers",
    "not ticked"
   ]
  ],
  "message": "",
  "after": [
   [
    "Sheet header",
    "by signing you agree Eko Sunline Solar may contact you about your enquiry"
   ]
  ]
 },
 {
  "id": "c4",
  "time": "08:15",
  "lead": "L4",
  "heading": "Event sign up sheet, same event",
  "lines": [
   [
    "Name",
    "Tamuno Briggs"
   ],
   [
    "Phone",
    "0809 555 0188"
   ],
   [
    "Email",
    "tamuno.briggs@example.com"
   ],
   [
    "Location",
    "Lekki, Lagos"
   ],
   [
    "Interested in",
    "solar for a new house"
   ],
   [
    "Note",
    "“House ready about September.”"
   ],
   [
    "Best way to reach me",
    "Email"
   ],
   [
    "News and offers",
    "ticked"
   ]
  ],
  "message": "",
  "after": []
 },
 {
  "id": "c5",
  "time": "08:20",
  "lead": "L5",
  "heading": "Phone message log, voicemail",
  "lines": [],
  "message": "Emeka Obi, Enugu. I want a 5kVA inverter and four batteries for my duplex. I am ready to pay a deposit this week. Call me back on 0816 555 0177.",
  "after": []
 },
 {
  "id": "c6",
  "time": "08:30",
  "lead": "L6",
  "heading": "WhatsApp message",
  "lines": [
   [
    "Number",
    "+234 705 555 0166"
   ],
   [
    "Profile name",
    "Segun B."
   ]
  ],
  "message": "Good morning. My name is Segun Balogun. I am the admin officer at a nursery and primary school in Ikeja. We want a 10kVA solar system for the school block. The proprietress will decide. We want it installed before the end of March. Please send us an idea of the cost.",
  "after": [
   [
    "WhatsApp window",
    "open until Tue 08:30"
   ]
  ]
 },
 {
  "id": "c7",
  "time": "08:35",
  "lead": "L7",
  "heading": "Web form",
  "lines": [
   [
    "Name",
    "Kehinde Taylor"
   ],
   [
    "Phone",
    "+44 7700 900123"
   ],
   [
    "Email",
    "kehinde.taylor@example.com"
   ]
  ],
  "message": "I live in London. I am paying for solar and batteries at my parents’ house in Ikorodu, Lagos. I make the decision and my parents agree. We want it installed by the first week of February. My budget is about ₦6,000,000. Please call me on weekdays between 1 pm and 3 pm London time.",
  "after": [
   [
    "Best way to reach me",
    "Phone call"
   ],
   [
    "Ticked",
    "contact me about this enquiry"
   ],
   [
    "Not ticked",
    "news and offers"
   ]
  ]
 },
 {
  "id": "c8",
  "time": "08:40",
  "lead": "L2",
  "heading": "Web form",
  "lines": [
   [
    "Name",
    "Chidi Nwosu"
   ],
   [
    "Phone",
    "08035550142"
   ],
   [
    "Email",
    "chidi.nwosu@example.com"
   ]
  ],
  "message": "I messaged you on WhatsApp this morning. I spoke to my landlord, Mr Adeniyi, and he agrees we can install solar in the flat in Yaba. We want it done by the end of March.",
  "after": [
   [
    "Best way to reach me",
    "WhatsApp"
   ],
   [
    "Ticked",
    "contact me about this enquiry"
   ],
   [
    "Not ticked",
    "news and offers"
   ]
  ]
 },
 {
  "id": "c9",
  "time": "08:40",
  "lead": "L8",
  "heading": "Web form",
  "lines": [
   [
    "Name",
    "Ngozi Eze"
   ],
   [
    "Phone",
    "0802 555 0123"
   ],
   [
    "Email",
    "ngozi.eze@example.com"
   ]
  ],
  "message": "The generator at my salon in Ikeja has stopped starting. I need someone to repair it this week. I own the salon.",
  "after": [
   [
    "Best way to reach me",
    "Email"
   ],
   [
    "Ticked",
    "contact me about this enquiry"
   ],
   [
    "Not ticked",
    "news and offers"
   ]
  ]
 }
];
export const TASKS1 = [
 {
  "id": "L1",
  "title": "First reply to Folake Adeyemi",
  "chip": "No WhatsApp message from this lead"
 },
 {
  "id": "L2",
  "title": "First reply to Chidi Nwosu",
  "chip": "WhatsApp window open until Tue 08:10 WAT"
 },
 {
  "id": "L3",
  "title": "Referral note for H. Ibrahim"
 },
 {
  "id": "L4",
  "title": "First reply to Tamuno Briggs"
 },
 {
  "id": "L5",
  "title": "Reply to Emeka Obi"
 },
 {
  "id": "L6",
  "title": "First reply to Segun Balogun",
  "chip": "WhatsApp window open until Tue 08:30 WAT"
 },
 {
  "id": "L7",
  "title": "First reply to Kehinde Taylor"
 },
 {
  "id": "L8",
  "title": "Reply to Ngozi Eze"
 }
];
export const THREADS3 = [
 {
  "id": "L1",
  "channel": "WhatsApp",
  "time": "09:12",
  "text": "Thank you Tola. Yes please book the survey. I can do Thursday or Friday between 11 and 1. I bake before 11 and take deliveries after 2.",
  "expression": "pleased",
  "chip": "WhatsApp window open until Thu 09:12 WAT",
  "title": "Folake Adeyemi replied"
 },
 {
  "id": "L2",
  "channel": "WhatsApp",
  "time": "09:20",
  "text": "Thanks Tola. Mr Adeniyi is free on Friday after 2 pm. How much will it cost?",
  "expression": "pleased",
  "chip": "WhatsApp window open until Thu 09:20 WAT",
  "title": "Chidi Nwosu replied"
 },
 {
  "id": "L4",
  "channel": "Email",
  "time": "09:00",
  "text": "Thank you, but please do not contact me again. I will call you when the house is ready.",
  "expression": "concerned",
  "title": "Tamuno Briggs replied"
 },
 {
  "id": "L6",
  "channel": "WhatsApp",
  "time": null,
  "text": "",
  "expression": "neutral",
  "chip": "WhatsApp window closed Tue 08:30 WAT",
  "title": "Segun Balogun has not replied",
  "note": "No reply since Monday."
 },
 {
  "id": "L7",
  "channel": "Email",
  "time": "08:50",
  "text": "Hello Tola. Thursday 14 January works. Any time between 1 pm and 3 pm London time.",
  "expression": "pleased",
  "title": "Kehinde Taylor replied"
 }
];
export const SLOTS = {
 "days": [
  {
   "date": "2027-01-14",
   "short": "Thu 14 Jan"
  },
  {
   "date": "2027-01-15",
   "short": "Fri 15 Jan"
  }
 ],
 "survey": {
  "minutes": 45,
  "times": [
   "09:00",
   "11:30",
   "14:30"
  ],
  "booked": [
   "2027-01-14T14:30"
  ]
 },
 "call": {
  "minutes": 30,
  "times": [
   "08:00",
   "08:30",
   "09:00",
   "09:30",
   "10:00",
   "10:30",
   "11:00",
   "11:30",
   "12:00",
   "12:30",
   "14:00",
   "14:30",
   "15:00",
   "15:30"
  ]
 },
 "london": [
  "07:00",
  "07:30",
  "08:00",
  "08:30",
  "09:00",
  "09:30",
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "12:30",
  "13:00",
  "13:30",
  "14:00",
  "14:30",
  "15:00",
  "15:30"
 ]
};
export const REFERENCE = [
 {
  "id": "what",
  "title": "What we sell and where",
  "blocks": [
   {
    "t": "ul",
    "items": [
     "We sell and install solar panels, inverters and batteries. We do not maintain other installers’ systems or supply or repair generators.",
     "Service area: Lagos and Ogun states.",
     "Desk hours: Monday to Friday, 08:00 to 16:00 WAT. Closed 13:00 to 14:00.",
     "Prices are given only after a free site survey. A survey takes about 45 minutes. No deposit is taken before the survey."
    ]
   }
  ]
 },
 {
  "id": "fields",
  "title": "Tracker fields",
  "blocks": [
   {
    "t": "ul",
    "items": [
     "Required: filled for every lead. A value such as Not stated still counts as filled.",
     "Optional: filled only when the lead gives it.",
     "Not collected: personal and financial details of the lead that no rule here needs. The tracker never holds them."
    ]
   }
  ]
 },
 {
  "id": "contact",
  "title": "Contact and permission",
  "blocks": [
   {
    "t": "ul",
    "items": [
     "First reply: within 1 working hour of the first capture. A repeat capture does not restart the clock.",
     "Every first message names you and Eko Sunline Solar.",
     "Reply on the lead’s preferred channel when the rules allow it. Keep to any hours the lead gives for calls.",
     "Contact about an enquiry is allowed when the lead made the enquiry. Promotions need a tick for news and offers. A request to stop contact is honoured at once."
    ]
   }
  ]
 },
 {
  "id": "qualify",
  "title": "Qualified, priority and nurture",
  "blocks": [
   {
    "t": "p",
    "text": "Qualified means all four are true in the lead’s own words: in the service area, a need we serve, the lead is the decision maker or the decision maker agrees, and the lead will buy within 90 days. Budget is recorded for every lead and never decides the status."
   },
   {
    "t": "ul",
    "items": [
     "Need: Yes when the lead asks for something we sell. No when the lead asks for something we do not sell. Unclear when the message does not say.",
     "Authority: Decision maker when the lead decides. Decision maker agrees when the lead says the person who decides agrees. Influencer only when someone else decides. Unknown when the message does not say.",
     "Budget: Stated when the lead gives an amount or a range. Not stated when the lead does not."
    ]
   },
   {
    "t": "ul",
    "items": [
     "High: Qualified and within 30 days.",
     "Medium: Qualified beyond 30 days, or In qualification with the need confirmed and in the service area.",
     "Low: contact details unusable, or need or area unconfirmed.",
     "Nurture: status is Nurture.",
     "None: status is Disqualified."
    ]
   },
   {
    "t": "p",
    "text": "Nurture means need confirmed, timeline beyond 90 days and an offers tick recorded. Review date: 60 days after capture. Disqualified needs a specific reason from the list."
   }
  ]
 },
 {
  "id": "follow",
  "title": "Follow up days and WhatsApp",
  "blocks": [
   {
    "t": "ul",
    "items": [
     "Follow up days: the first touch is day 1. Touches fall on days 1, 3, 6, 10, 15 and 20. Change the angle or channel each time. A date on a weekend moves to Monday.",
     "WhatsApp: free text is allowed only within 24 hours of the lead’s last message. Otherwise send a template message. The thread shows when the window closes.",
     "Time: Lagos is WAT, UTC+1, all year. London is GMT, UTC+0, in January."
    ]
   }
  ]
 },
 {
  "id": "status",
  "title": "Status meanings",
  "blocks": [
   {
    "t": "table",
    "head": [
     "Status",
     "Meaning"
    ],
    "rows": [
     [
      "New",
      "Captured, and the contact details are unusable or no check is confirmed"
     ],
     [
      "Attempted contact",
      "We sent a message or called and have no reply"
     ],
     [
      "Connected",
      "The lead replied or spoke to us and checks are still open"
     ],
     [
      "In qualification",
      "At least one check is confirmed and at least one is open"
     ],
     [
      "Qualified",
      "All four checks are confirmed in the lead’s own words"
     ],
     [
      "Appointment booked",
      "A date and time are agreed and recorded"
     ],
     [
      "Nurture",
      "As defined above, with a reason and a review date"
     ],
     [
      "Disqualified",
      "A check failed or the lead asked us to stop. Reason recorded"
     ],
     [
      "Closed won, Closed lost",
      "Set by the sales team when a deal ends"
     ]
    ]
   }
  ]
 },
 {
  "id": "slots",
  "title": "Booking slots",
  "blocks": [
   {
    "t": "p",
    "text": "Site survey (45 minutes). Thursday 14 January: 09:00, 11:30, 14:30 (booked for another customer). Friday 15 January: 09:00, 11:30, 14:30."
   },
   {
    "t": "p",
    "text": "Call (30 minutes, WAT). Thursday 14 and Friday 15 January: every 30 minutes from 08:00 to 12:30, closed 13:00 to 14:00, then 14:00, 14:30, 15:00 and 15:30."
   }
  ]
 }
];
export const PARTS = [
 "Introduce",
 "Reason",
 "Permission",
 "Question",
 "Next step"
];
export const OPTIONS = {
 "c.L1.p1": [
  {
   "id": "o1",
   "text": "Good morning Folake, this is Tola at Sunline Energy."
  },
  {
   "id": "o2",
   "text": "Good morning Folake, this is Tola at Eko Sunline Solar."
  },
  {
   "id": "o3",
   "text": "Good morning Folake, this is Eko Sunline Solar."
  }
 ],
 "c.L1.p2": [
  {
   "id": "o1",
   "text": "I am replying to your web form enquiry about an inverter and batteries for your bakery in Surulere."
  },
  {
   "id": "o2",
   "text": "I am replying to your enquiry about an inverter and batteries."
  },
  {
   "id": "o3",
   "text": "I am following up on the quote we sent for the inverter and batteries at your bakery in Surulere."
  }
 ],
 "c.L1.p3": [
  {
   "id": "o1",
   "text": "Please tell me if you would rather speak by phone or email than continue here on WhatsApp."
  },
  {
   "id": "o2",
   "text": "I will also keep you posted on our latest solar offers and news through this chat from now on."
  },
  {
   "id": "o3",
   "text": "I will use these details only for your enquiry. Is it all right to continue here on WhatsApp?"
  }
 ],
 "c.L1.p4": [
  {
   "id": "o1",
   "text": "A system for a bakery like yours costs about ₦1,800,000. Is that within your budget?"
  },
  {
   "id": "o2",
   "text": "Which equipment must keep running during a power cut?"
  },
  {
   "id": "o3",
   "text": "How many hours without power do you usually have each day?"
  }
 ],
 "c.L1.p5": [
  {
   "id": "o1",
   "text": "Next step: a free site survey at your shop, about 45 minutes. Prices are given after the survey."
  },
  {
   "id": "o2",
   "text": "Next step: one of our team will visit your shop to look at the work and talk about options."
  },
  {
   "id": "o3",
   "text": "Next step: I will send you a quote for the inverter and batteries today so that you can compare."
  }
 ],
 "c.L2.p1": [
  {
   "id": "o1",
   "text": "Good morning Chidi, this is Tola at Eko Sunline Solar."
  },
  {
   "id": "o2",
   "text": "Good morning, this is Eko Sunline Solar."
  },
  {
   "id": "o3",
   "text": "Good morning Chidi, this is Tola at Eko Solar Power."
  }
 ],
 "c.L2.p2": [
  {
   "id": "o1",
   "text": "I am replying to your message about solar."
  },
  {
   "id": "o2",
   "text": "I am following up on the survey we did at your flat in Yaba last week."
  },
  {
   "id": "o3",
   "text": "I am replying to your WhatsApp message about solar for your flat in Yaba."
  }
 ],
 "c.L2.p3": [
  {
   "id": "o1",
   "text": "I will also send you news and offers on this chat from time to time. You can ignore them."
  },
  {
   "id": "o2",
   "text": "I will use this chat only to deal with your enquiry. Tell me if you prefer another way to talk."
  },
  {
   "id": "o3",
   "text": "Please tell me if you would rather talk by phone or email instead of here on WhatsApp."
  }
 ],
 "c.L2.p4": [
  {
   "id": "o1",
   "text": "Which items must the system power in the flat?"
  },
  {
   "id": "o2",
   "text": "How many people live in the flat?"
  },
  {
   "id": "o3",
   "text": "Which bank do you use? I will send you the payment details for the survey."
  }
 ],
 "c.L2.p5": [
  {
   "id": "o1",
   "text": "Next step: a free site survey at the flat. I will agree a time with you that suits you."
  },
  {
   "id": "o2",
   "text": "Next step: I will send your landlord a price list so that he can approve the system before the survey."
  },
  {
   "id": "o3",
   "text": "Next step: a free site survey at the flat, with your landlord there. Prices are given after the survey."
  }
 ],
 "c.L4.p1": [
  {
   "id": "o1",
   "text": "Good morning Tamuno, this is Tola at Sunline Home Energy."
  },
  {
   "id": "o2",
   "text": "Good morning Tamuno, this is Tola at Eko Sunline Solar."
  },
  {
   "id": "o3",
   "text": "Good morning, this is Eko Sunline Solar."
  }
 ],
 "c.L4.p2": [
  {
   "id": "o1",
   "text": "I am replying to your sign up at our Ikeja trade fair stand on Saturday about solar for your new house in Lekki."
  },
  {
   "id": "o2",
   "text": "Thank you for visiting our stand at the Ikeja trade fair on Saturday and for leaving your details."
  },
  {
   "id": "o3",
   "text": "I am following up on your call to our office about solar for your new house in Lekki last week."
  }
 ],
 "c.L4.p3": [
  {
   "id": "o1",
   "text": "Is email still the best way to reach you, or would you prefer WhatsApp or a phone call?"
  },
  {
   "id": "o2",
   "text": "I will also phone you tomorrow and visit the site next week to talk it through with you."
  },
  {
   "id": "o3",
   "text": "You ticked news and offers, so I will keep in touch by email. Tell me if you want fewer messages."
  }
 ],
 "c.L4.p4": [
  {
   "id": "o1",
   "text": "Can we visit the site this week to take measurements for the system?"
  },
  {
   "id": "o2",
   "text": "Would you like us to check in again around March, before the house is ready?"
  },
  {
   "id": "o3",
   "text": "How big is the house, and how many floors does it have?"
  }
 ],
 "c.L4.p5": [
  {
   "id": "o1",
   "text": "Next step: I will check in around March. Reply any time before then."
  },
  {
   "id": "o2",
   "text": "Next step: I will check in with you again in a few weeks."
  },
  {
   "id": "o3",
   "text": "Next step: a free site survey at the house this week, about 45 minutes."
  }
 ],
 "c.L6.p1": [
  {
   "id": "o1",
   "text": "Good morning, this is Eko Sunline Solar."
  },
  {
   "id": "o2",
   "text": "Good morning Segun, this is Tola at Lagos Solar Hub."
  },
  {
   "id": "o3",
   "text": "Good morning Segun, this is Tola at Eko Sunline Solar."
  }
 ],
 "c.L6.p2": [
  {
   "id": "o1",
   "text": "I am replying with the cost idea you asked for on the 10kVA solar system for the school block."
  },
  {
   "id": "o2",
   "text": "I am replying to your message about a 10kVA solar system for the school block in Ikeja."
  },
  {
   "id": "o3",
   "text": "I am replying to your message about solar for the school."
  }
 ],
 "c.L6.p3": [
  {
   "id": "o1",
   "text": "I will use this chat only for your enquiry. Is it all right to continue here on WhatsApp?"
  },
  {
   "id": "o2",
   "text": "Is it all right to continue here on WhatsApp, or do you prefer a phone call?"
  },
  {
   "id": "o3",
   "text": "I will add the school to our offers list so that the proprietress sees our new deals."
  }
 ],
 "c.L6.p4": [
  {
   "id": "o1",
   "text": "Which hours does the school block use the most power?"
  },
  {
   "id": "o2",
   "text": "Can the school pay a deposit this week to secure a March installation date?"
  },
  {
   "id": "o3",
   "text": "Who makes the final decision on the system, and may I speak with them?"
  }
 ],
 "c.L6.p5": [
  {
   "id": "o1",
   "text": "Next step: I will send a quote for the 10kVA system to the school today for the proprietress."
  },
  {
   "id": "o2",
   "text": "Next step: after I speak with the decision maker, a free site survey. Prices are given after the survey."
  },
  {
   "id": "o3",
   "text": "Next step: a free site survey of the school block. Prices are given after the survey."
  }
 ],
 "c.L7.p1": [
  {
   "id": "o1",
   "text": "Good morning Kehinde, this is Tola at Naija Solar Link."
  },
  {
   "id": "o2",
   "text": "Good morning Kehinde, this is Tola at Eko Sunline Solar."
  },
  {
   "id": "o3",
   "text": "Good morning, this is Eko Sunline Solar."
  }
 ],
 "c.L7.p2": [
  {
   "id": "o1",
   "text": "I am replying to your web form enquiry about solar and batteries for your parents’ house in Ikorodu."
  },
  {
   "id": "o2",
   "text": "I am replying to your enquiry about solar and batteries."
  },
  {
   "id": "o3",
   "text": "I tried to call you this morning about your enquiry for solar and batteries for your parents’ house in Ikorodu."
  }
 ],
 "c.L7.p3": [
  {
   "id": "o1",
   "text": "Is it all right to continue by email until we speak by phone, and can I call on weekdays?"
  },
  {
   "id": "o2",
   "text": "I will call you at 8 am London time tomorrow, before you start work, to save you time."
  },
  {
   "id": "o3",
   "text": "I will use your details only for this enquiry and call only between 1 pm and 3 pm London time."
  }
 ],
 "c.L7.p4": [
  {
   "id": "o1",
   "text": "Could you take the call between 9 am and 11 am London time, when our desk is quiet?"
  },
  {
   "id": "o2",
   "text": "Which day this week suits you for a call between 1 pm and 3 pm London time?"
  },
  {
   "id": "o3",
   "text": "Which day this week suits you for a call?"
  }
 ],
 "c.L7.p5": [
  {
   "id": "o1",
   "text": "Next step: a 30 minute call to plan the survey. I will confirm the time in Lagos and London time."
  },
  {
   "id": "o2",
   "text": "Next step: a 30 minute call to confirm the site in Ikorodu and plan a survey for your parents."
  },
  {
   "id": "o3",
   "text": "Next step: send me your ID number and photos of the house so that I can prepare a quote for you."
  }
 ],
 "d.L6.p1": [
  {
   "id": "o1",
   "text": "Good morning, this is Eko Sunline Solar."
  },
  {
   "id": "o2",
   "text": "Good morning Segun, this is Tola at Eko Sunline Power."
  },
  {
   "id": "o3",
   "text": "Good morning Segun, this is Tola at Eko Sunline Solar."
  }
 ],
 "d.L6.p2": [
  {
   "id": "o1",
   "text": "I am calling about the quote we sent for the school’s 10kVA solar system."
  },
  {
   "id": "o2",
   "text": "I messaged you on Monday about the 10kVA solar system for the school."
  },
  {
   "id": "o3",
   "text": "I am calling about your enquiry."
  }
 ],
 "d.L6.p3": [
  {
   "id": "o1",
   "text": "Is now a good time to talk for two minutes?"
  },
  {
   "id": "o2",
   "text": "I only need a few minutes of your time."
  },
  {
   "id": "o3",
   "text": "This will be quick, so let me carry on."
  }
 ],
 "d.L6.p4": [
  {
   "id": "o1",
   "text": "Who makes the final decision, and may I speak with them?"
  },
  {
   "id": "o2",
   "text": "Did you see my message on Monday, or should I send it again?"
  },
  {
   "id": "o3",
   "text": "Would a one page summary help you take this to the proprietress?"
  }
 ],
 "d.L6.p5": [
  {
   "id": "o1",
   "text": "Next step: I will message you every day until you reply, so that you do not miss it."
  },
  {
   "id": "o2",
   "text": "Next step: I will send the one page summary today and call again on Monday."
  },
  {
   "id": "o3",
   "text": "Next step: I will send the one page summary today and wait for your reply."
  }
 ],
 "c.L5.reply": [
  {
   "id": "o1",
   "text": "Good morning Emeka, this is Tola at Eko Sunline Solar. Thank you for your call. We cannot serve your duplex in Enugu."
  },
  {
   "id": "o2",
   "text": "Good morning Emeka, this is Tola at Eko Sunline Solar. Thank you for your call. We do not install in Enugu yet, but I will add your number to our list and tell you when we start there. I will also send you our offers."
  },
  {
   "id": "o3",
   "text": "Good morning Emeka, this is Tola at Eko Sunline Solar. Thank you for your call. We install only in Lagos and Ogun states, so we cannot serve your duplex in Enugu. We will not use your number for anything else."
  }
 ],
 "d.L2.price": [
  {
   "id": "o1",
   "text": "I cannot give a price yet because it depends on the flat."
  },
  {
   "id": "o2",
   "text": "Prices are given after a free site survey, because the cost depends on your flat and what it must power."
  },
  {
   "id": "o3",
   "text": "Most two bedroom flats cost between ₦1,200,000 and ₦2,000,000. The survey will confirm the exact price."
  }
 ],
 "d.L1.confirm": [
  {
   "id": "o1",
   "text": "Confirmed: {slot} at your bakery in Surulere, about 45 minutes. Please reply to confirm."
  },
  {
   "id": "o2",
   "text": "Confirmed: {slot} at our office in Ikeja, about 45 minutes. Please bring your latest electricity bills."
  },
  {
   "id": "o3",
   "text": "Your site survey at the bakery in Surulere is booked for {day and date}. Our surveyor will call you to agree the time."
  }
 ],
 "d.L2.confirm": [
  {
   "id": "o1",
   "text": "Confirmed: {slot} at your flat in Yaba, about 45 minutes. The survey fee of ₦15,000 is due on the day. Please reply to confirm."
  },
  {
   "id": "o2",
   "text": "Confirmed: {slot} at your flat in Yaba, about 45 minutes. Please reply to confirm."
  },
  {
   "id": "o3",
   "text": "Confirmed: {slot} at your flat in Yaba, about 45 minutes. Please ask Mr Adeniyi to attend and reply to confirm."
  }
 ],
 "d.L7.confirm": [
  {
   "id": "o1",
   "text": "Confirmed: a 30 minute call on {day and date} at {WAT time} London time, which is {London time} Lagos time. Please reply to confirm."
  },
  {
   "id": "o2",
   "text": "Confirmed: a 30 minute call on {day and date} at {WAT time} Lagos time, which is {London time} London time. Please reply to confirm."
  },
  {
   "id": "o3",
   "text": "Confirmed: a 30 minute call on {day and date} at {WAT time} Lagos time. Please reply to confirm."
  }
 ],
 "d.L4.reply": [
  {
   "id": "o1",
   "text": "Understood, Tamuno. We have taken you off our promotions list. We will still check in once in March."
  },
  {
   "id": "o2",
   "text": "Understood, Tamuno. We will not contact you again. Thank you for your interest."
  },
  {
   "id": "o3",
   "text": "Thank you, Tamuno. May I ask why? We can offer you a discount if you reconsider."
  },
  {
   "id": "o4",
   "text": "Send no reply."
  }
 ],
 "c.L8.reply": [
  {
   "id": "o1",
   "text": "Good morning Ngozi, this is Tola at Eko Sunline Solar. Thank you for your enquiry. We do not repair generators, but we can install a solar system that replaces your generator. May I call you this afternoon to talk about the cost?"
  },
  {
   "id": "o2",
   "text": "Good morning Ngozi, this is Tola at Eko Sunline Solar. Thank you for your enquiry. We sell and install solar panels, inverters and batteries, so we cannot repair your generator. A generator technician can help you. We will not use your details for anything else."
  },
  {
   "id": "o3",
   "text": "Good morning Ngozi, this is Tola at Eko Sunline Solar. Thank you for your enquiry. We cannot help with generator repairs."
  }
 ]
};
export const L3_LINES = [
 {
  "id": "l1",
  "text": "Name: H. Ibrahim"
 },
 {
  "id": "l2",
  "text": "Phone: 0803 555 0100"
 },
 {
  "id": "l3",
  "text": "Phone as written: 0803 555 01 (short of digits, please check the sheet)"
 },
 {
  "id": "l4",
  "text": "Contact permission: news and offers allowed"
 },
 {
  "id": "l5",
  "text": "Source: Ikeja trade fair sign up sheet, Saturday 9 January 2027"
 },
 {
  "id": "l6",
  "text": "Enquiry: an inverter for fridges at a pharmacy in Ikeja"
 }
];
