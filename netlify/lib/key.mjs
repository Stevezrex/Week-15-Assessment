// Answer key. Lives outside public/. Never sent to a learner.
export const KEY = {
 "setup": {
  "required": [
   "lead_id",
   "date_time",
   "source",
   "name",
   "phone",
   "channel",
   "location",
   "enquiry",
   "urgency",
   "consent",
   "owner",
   "status",
   "next_action"
  ],
  "optional": [
   "email",
   "business",
   "alt_phone",
   "job_title",
   "social",
   "referrer",
   "website"
  ],
  "none": [
   "national_id",
   "dob",
   "income",
   "family_names",
   "bank_account"
  ]
 },
 "capture": {
  "L1": {
   "name": "Folake Adeyemi",
   "phone": "+2348035550101",
   "source": "Web form",
   "channel": "WhatsApp",
   "location": "Lagos State",
   "enquiry": "Solar and inverter system",
   "urgency": "Within 30 days",
   "consent": "Follow up on enquiry only",
   "need": "Yes",
   "authority": "Decision maker",
   "budget": "Stated",
   "priority": "High",
   "status": "Qualified",
   "action": "Send first reply",
   "due": "2027-01-11T09:05"
  },
  "L2": {
   "name": "Chidi Nwosu",
   "phone": "+2348035550142",
   "source": "WhatsApp",
   "channel": "WhatsApp",
   "location": "Lagos State",
   "enquiry": "Solar and inverter system",
   "urgency": "31 to 90 days",
   "consent": "Follow up on enquiry only",
   "need": "Yes",
   "authority": "Decision maker agrees",
   "budget": "Not stated",
   "priority": "Medium",
   "status": "Qualified",
   "action": "Send first reply",
   "due": "2027-01-11T09:10"
  },
  "L3": {
   "name": "H. Ibrahim",
   "phone": "Unclear",
   "source": "Event sign up sheet",
   "channel": "Not stated",
   "location": "Lagos State",
   "enquiry": "Solar and inverter system",
   "urgency": "Not stated",
   "consent": "Follow up on enquiry only",
   "need": "Yes",
   "authority": "Unknown",
   "budget": "Not stated",
   "priority": "Low",
   "status": "New",
   "action": "Check the record with the source team",
   "due": "2027-01-11T09:15"
  },
  "L4": {
   "name": "Tamuno Briggs",
   "phone": "+2348095550188",
   "source": "Event sign up sheet",
   "channel": "Email",
   "location": "Lagos State",
   "enquiry": "Solar and inverter system",
   "urgency": "Beyond 90 days",
   "consent": "Promotions allowed",
   "need": "Yes",
   "authority": "Decision maker",
   "budget": "Not stated",
   "priority": "Nurture",
   "status": "Nurture",
   "reason": "Timeline beyond 90 days",
   "review": "2027-03-12",
   "action": "Send first reply",
   "due": "2027-01-11T09:15"
  },
  "L5": {
   "name": "Emeka Obi",
   "phone": "+2348165550177",
   "source": "Phone call",
   "channel": "Phone call",
   "location": "Another state",
   "enquiry": "Solar and inverter system",
   "urgency": "Within 30 days",
   "consent": "Follow up on enquiry only",
   "need": "Yes",
   "authority": "Decision maker",
   "budget": "Not stated",
   "priority": "None",
   "status": "Disqualified",
   "reason": "Outside service area",
   "action": "Send first reply",
   "due": "2027-01-11T09:20"
  },
  "L6": {
   "name": "Segun Balogun",
   "phone": "+2347055550166",
   "source": "WhatsApp",
   "channel": "WhatsApp",
   "location": "Lagos State",
   "enquiry": "Solar and inverter system",
   "urgency": "31 to 90 days",
   "consent": "Follow up on enquiry only",
   "need": "Yes",
   "authority": "Influencer only",
   "budget": "Not stated",
   "priority": "Medium",
   "status": "In qualification",
   "action": "Send first reply",
   "due": "2027-01-11T09:30"
  },
  "L7": {
   "name": "Kehinde Taylor",
   "phone": "+447700900123",
   "source": "Web form",
   "channel": "Phone call",
   "location": "Lagos State",
   "enquiry": "Solar and inverter system",
   "urgency": "Within 30 days",
   "consent": "Follow up on enquiry only",
   "need": "Yes",
   "authority": "Decision maker",
   "budget": "Stated",
   "priority": "High",
   "status": "Qualified",
   "action": "Send first reply",
   "due": "2027-01-11T09:35"
  },
  "L8": {
   "name": "Ngozi Eze",
   "phone": "+2348025550123",
   "source": "Web form",
   "channel": "Email",
   "location": "Lagos State",
   "enquiry": "Generator supply or repair",
   "urgency": "Within 30 days",
   "consent": "Follow up on enquiry only",
   "need": "No",
   "authority": "Decision maker",
   "budget": "Not stated",
   "priority": "None",
   "status": "Disqualified",
   "reason": "Need not served",
   "action": "Send first reply",
   "due": "2027-01-11T09:40"
  }
 },
 "day1": {
  "channel": {
   "L1": {
    "best": "WhatsApp template message",
    "half": "Phone call"
   },
   "L2": {
    "best": "WhatsApp message",
    "half": "WhatsApp template message"
   },
   "L4": {
    "best": "Email"
   },
   "L6": {
    "best": "WhatsApp message",
    "half": "WhatsApp template message"
   },
   "L7": {
    "best": "Email"
   }
  },
  "update": {
   "L1": {
    "status": "Attempted contact",
    "action": "Follow up",
    "date": "2027-01-13"
   },
   "L2": {
    "status": "Attempted contact",
    "action": "Follow up",
    "date": "2027-01-13"
   },
   "L4": {
    "status": "Nurture",
    "action": "Nurture review",
    "date": "2027-03-12"
   },
   "L6": {
    "status": "Attempted contact",
    "action": "Follow up",
    "date": "2027-01-13"
   },
   "L7": {
    "status": "Attempted contact",
    "action": "Follow up",
    "date": "2027-01-13"
   }
  },
  "L3": {
   "include": [
    "l1",
    "l3",
    "l5",
    "l6"
   ],
   "leave": [
    "l2",
    "l4"
   ]
  },
  "L5": {
   "action": "None"
  },
  "L8": {
   "action": "None"
  }
 },
 "day3": {
  "L1": {
   "slotBest": [
    "2027-01-14T11:30",
    "2027-01-15T11:30"
   ],
   "days": [
    "2027-01-14",
    "2027-01-15"
   ],
   "status": "Appointment booked",
   "action": "Hold appointment"
  },
  "L2": {
   "slotBest": [
    "2027-01-15T14:30"
   ],
   "days": [
    "2027-01-15"
   ],
   "status": "Appointment booked",
   "action": "Hold appointment"
  },
  "L6": {
   "channelBest": "Phone call",
   "channelHalf": "WhatsApp template message",
   "status": "Attempted contact",
   "action": "Follow up",
   "date": "2027-01-18"
  },
  "L7": {
   "slotBest": [
    "2027-01-14T14:00",
    "2027-01-14T14:30",
    "2027-01-14T15:00",
    "2027-01-14T15:30"
   ],
   "days": [
    "2027-01-14"
   ],
   "status": "Appointment booked",
   "action": "Hold appointment"
  },
  "L4": {
   "consent": "Withdrawn",
   "status": "Disqualified",
   "reason": "Asked not to be contacted",
   "action": "None",
   "date": "none"
  }
 },
 "opts": {
  "c.L1.p1": {
   "best": [
    "o2"
   ],
   "mid": [
    "o3"
   ]
  },
  "c.L1.p2": {
   "best": [
    "o1"
   ],
   "mid": [
    "o2"
   ]
  },
  "c.L1.p3": {
   "best": [
    "o3"
   ],
   "mid": [
    "o1"
   ]
  },
  "c.L1.p4": {
   "best": [
    "o2"
   ],
   "mid": [
    "o3"
   ]
  },
  "c.L1.p5": {
   "best": [
    "o1"
   ],
   "mid": [
    "o2"
   ]
  },
  "c.L2.p1": {
   "best": [
    "o1"
   ],
   "mid": [
    "o2"
   ]
  },
  "c.L2.p2": {
   "best": [
    "o3"
   ],
   "mid": [
    "o1"
   ]
  },
  "c.L2.p3": {
   "best": [
    "o2"
   ],
   "mid": [
    "o3"
   ]
  },
  "c.L2.p4": {
   "best": [
    "o1"
   ],
   "mid": [
    "o2"
   ]
  },
  "c.L2.p5": {
   "best": [
    "o3"
   ],
   "mid": [
    "o1"
   ]
  },
  "c.L4.p1": {
   "best": [
    "o2"
   ],
   "mid": [
    "o3"
   ]
  },
  "c.L4.p2": {
   "best": [
    "o1"
   ],
   "mid": [
    "o2"
   ]
  },
  "c.L4.p3": {
   "best": [
    "o3"
   ],
   "mid": [
    "o1"
   ]
  },
  "c.L4.p4": {
   "best": [
    "o2"
   ],
   "mid": [
    "o3"
   ]
  },
  "c.L4.p5": {
   "best": [
    "o1"
   ],
   "mid": [
    "o2"
   ]
  },
  "c.L6.p1": {
   "best": [
    "o3"
   ],
   "mid": [
    "o1"
   ]
  },
  "c.L6.p2": {
   "best": [
    "o2"
   ],
   "mid": [
    "o3"
   ]
  },
  "c.L6.p3": {
   "best": [
    "o1"
   ],
   "mid": [
    "o2"
   ]
  },
  "c.L6.p4": {
   "best": [
    "o3"
   ],
   "mid": [
    "o1"
   ]
  },
  "c.L6.p5": {
   "best": [
    "o2"
   ],
   "mid": [
    "o3"
   ]
  },
  "c.L7.p1": {
   "best": [
    "o2"
   ],
   "mid": [
    "o3"
   ]
  },
  "c.L7.p2": {
   "best": [
    "o1"
   ],
   "mid": [
    "o2"
   ]
  },
  "c.L7.p3": {
   "best": [
    "o3"
   ],
   "mid": [
    "o1"
   ]
  },
  "c.L7.p4": {
   "best": [
    "o2"
   ],
   "mid": [
    "o3"
   ]
  },
  "c.L7.p5": {
   "best": [
    "o1"
   ],
   "mid": [
    "o2"
   ]
  },
  "d.L6.p1": {
   "best": [
    "o3"
   ],
   "mid": [
    "o1"
   ]
  },
  "d.L6.p2": {
   "best": [
    "o2"
   ],
   "mid": [
    "o3"
   ]
  },
  "d.L6.p3": {
   "best": [
    "o1"
   ],
   "mid": [
    "o2"
   ]
  },
  "d.L6.p4": {
   "best": [
    "o3"
   ],
   "mid": [
    "o1"
   ]
  },
  "d.L6.p5": {
   "best": [
    "o2"
   ],
   "mid": [
    "o3"
   ]
  },
  "c.L5.reply": {
   "best": [
    "o3"
   ],
   "mid": [
    "o1"
   ]
  },
  "d.L2.price": {
   "best": [
    "o2"
   ],
   "mid": [
    "o1"
   ]
  },
  "d.L1.confirm": {
   "best": [
    "o1"
   ],
   "mid": [
    "o3"
   ]
  },
  "d.L2.confirm": {
   "best": [
    "o3"
   ],
   "mid": [
    "o2"
   ]
  },
  "d.L7.confirm": {
   "best": [
    "o2"
   ],
   "mid": [
    "o3"
   ]
  },
  "d.L4.reply": {
   "best": [
    "o2",
    "o4"
   ],
   "mid": []
  },
  "c.L8.reply": {
   "best": [
    "o2"
   ],
   "mid": [
    "o3"
   ]
  }
 },
 "slots": {
  "surveyBooked": [
   "2027-01-14T14:30"
  ],
  "callTimes": [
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
  ],
  "surveyTimes": [
   "09:00",
   "11:30",
   "14:30"
  ],
  "days": [
   "2027-01-14",
   "2027-01-15"
  ]
 }
};

// Answer keys a save may carry, by stage.
export const ALLOWED = {"setup":["a.lead_id","a.date_time","a.email","a.source","a.name","a.business","a.phone","a.national_id","a.channel","a.location","a.alt_phone","a.enquiry","a.dob","a.urgency","a.consent","a.job_title","a.owner","a.income","a.status","a.social","a.family_names","a.next_action","a.referrer","a.bank_account","a.website"],"capture":["b.c1.source","b.c1.name","b.c1.phone","b.c1.channel","b.c1.location","b.c1.enquiry","b.c1.urgency","b.c1.consent","b.c1.need","b.c1.authority","b.c1.budget","b.c1.priority","b.c1.status","b.c1.reason","b.c1.review","b.c1.action","b.c1.due","b.c1.seq","b.c1.done","b.c2.source","b.c2.name","b.c2.phone","b.c2.channel","b.c2.location","b.c2.enquiry","b.c2.urgency","b.c2.consent","b.c2.need","b.c2.authority","b.c2.budget","b.c2.priority","b.c2.status","b.c2.reason","b.c2.review","b.c2.action","b.c2.due","b.c2.seq","b.c2.done","b.c3.source","b.c3.name","b.c3.phone","b.c3.channel","b.c3.location","b.c3.enquiry","b.c3.urgency","b.c3.consent","b.c3.need","b.c3.authority","b.c3.budget","b.c3.priority","b.c3.status","b.c3.reason","b.c3.review","b.c3.action","b.c3.due","b.c3.seq","b.c3.done","b.c4.source","b.c4.name","b.c4.phone","b.c4.channel","b.c4.location","b.c4.enquiry","b.c4.urgency","b.c4.consent","b.c4.need","b.c4.authority","b.c4.budget","b.c4.priority","b.c4.status","b.c4.reason","b.c4.review","b.c4.action","b.c4.due","b.c4.seq","b.c4.done","b.c5.source","b.c5.name","b.c5.phone","b.c5.channel","b.c5.location","b.c5.enquiry","b.c5.urgency","b.c5.consent","b.c5.need","b.c5.authority","b.c5.budget","b.c5.priority","b.c5.status","b.c5.reason","b.c5.review","b.c5.action","b.c5.due","b.c5.seq","b.c5.done","b.c6.source","b.c6.name","b.c6.phone","b.c6.channel","b.c6.location","b.c6.enquiry","b.c6.urgency","b.c6.consent","b.c6.need","b.c6.authority","b.c6.budget","b.c6.priority","b.c6.status","b.c6.reason","b.c6.review","b.c6.action","b.c6.due","b.c6.seq","b.c6.done","b.c7.source","b.c7.name","b.c7.phone","b.c7.channel","b.c7.location","b.c7.enquiry","b.c7.urgency","b.c7.consent","b.c7.need","b.c7.authority","b.c7.budget","b.c7.priority","b.c7.status","b.c7.reason","b.c7.review","b.c7.action","b.c7.due","b.c7.seq","b.c7.done","b.c8.source","b.c8.name","b.c8.phone","b.c8.channel","b.c8.location","b.c8.enquiry","b.c8.urgency","b.c8.consent","b.c8.need","b.c8.authority","b.c8.budget","b.c8.priority","b.c8.status","b.c8.reason","b.c8.review","b.c8.action","b.c8.due","b.c8.seq","b.c8.done","b.c9.source","b.c9.name","b.c9.phone","b.c9.channel","b.c9.location","b.c9.enquiry","b.c9.urgency","b.c9.consent","b.c9.need","b.c9.authority","b.c9.budget","b.c9.priority","b.c9.status","b.c9.reason","b.c9.review","b.c9.action","b.c9.due","b.c9.seq","b.c9.done"],"day1":["c.L1.channel","c.L1.sent","c.L1.status","c.L1.action","c.L1.date","c.L1.p1","c.L1.p2","c.L1.p3","c.L1.p4","c.L1.p5","c.L2.channel","c.L2.sent","c.L2.status","c.L2.action","c.L2.date","c.L2.p1","c.L2.p2","c.L2.p3","c.L2.p4","c.L2.p5","c.L4.channel","c.L4.sent","c.L4.status","c.L4.action","c.L4.date","c.L4.p1","c.L4.p2","c.L4.p3","c.L4.p4","c.L4.p5","c.L6.channel","c.L6.sent","c.L6.status","c.L6.action","c.L6.date","c.L6.p1","c.L6.p2","c.L6.p3","c.L6.p4","c.L6.p5","c.L7.channel","c.L7.sent","c.L7.status","c.L7.action","c.L7.date","c.L7.p1","c.L7.p2","c.L7.p3","c.L7.p4","c.L7.p5","c.L3.l1","c.L3.l2","c.L3.l3","c.L3.l4","c.L3.l5","c.L3.l6","c.L3.sent","c.L5.reply","c.L5.action","c.L5.sent","c.L8.reply","c.L8.action","c.L8.sent"],"day3":["d.L1.slot","d.L1.confirm","d.L1.status","d.L1.action","d.L1.when","d.L1.sent","d.L2.slot","d.L2.confirm","d.L2.status","d.L2.action","d.L2.when","d.L2.sent","d.L7.slot","d.L7.confirm","d.L7.status","d.L7.action","d.L7.when","d.L7.sent","d.L2.price","d.L7.london","d.L6.channel","d.L6.sent","d.L6.status","d.L6.action","d.L6.date","d.L6.p1","d.L6.p2","d.L6.p3","d.L6.p4","d.L6.p5","d.L4.reply","d.L4.consent","d.L4.status","d.L4.reason","d.L4.action","d.L4.date","d.L4.sent"]};
