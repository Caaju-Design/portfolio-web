/**
 * Perguntas de /services. Moram aqui (e não na página) porque o FAQ gerativo (ADR-038)
 * responde a partir delas: o que o modelo diz nunca contradiz o que a página afirma.
 */
export const faqs: { q: string; a: string }[] = [
  {
    q: "How do you price?",
    a: "Fixed for sprints and projects, monthly for partnerships. We'd rather quote after understanding what you actually need than anchor you to a number that fits someone else's problem. You'll have it in writing within a day of the call.",
  },
  {
    q: "How many clients do you take at once?",
    a: "Few, on purpose. We're selective: we take on work where design is treated as an investment, so every client gets senior attention, not a slot in a queue.",
  },
  {
    q: "What if it isn't working?",
    a: "Partnerships are monthly, with 30 days' notice and a no-penalty exit in the first two weeks. You shouldn't need a lawyer to stop working with us.",
  },
  {
    q: "Do you work with my timezone?",
    a: "We're in Rio de Janeiro, UTC−3. Six hours of real overlap with New York, five with London. Not a handover window — actual shared working hours.",
  },
  {
    q: "Do you build the product?",
    a: "No, and that's on purpose. Engineering stays with your team or with technology partners we connect you with. What we own is simplicity: we design it, document it in Portinari, follow the build and measure it, in usability tests before launch and in real usage after.",
  },
];
