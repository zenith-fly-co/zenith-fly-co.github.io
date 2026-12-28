export function faqGraph(faqs: { question: string; answer: string }[]) {
  return faqs.length ? [{
    '@type': 'FAQPage',
    mainEntity: faqs.map(({ question, answer }) => ({
      '@type': 'Question',
      name: question,
      acceptedAnswer: { '@type': 'Answer', text: answer },
    })),
  }] : [];
}
