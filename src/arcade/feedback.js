// Leave enough time for the final chord to resolve before a campaign round closes.
export const resultDuration = 900;

const captions = {
  complete: ['Round won', 'Victoria'],
  partial: ['Partial result', 'Resultado parcial'],
  failed: ['Game over', 'Fin de la partida'],
};

export function showRoundFeedback(stage, outcome, language) {
  stage.dataset.roundFeedback = outcome;
  stage.dataset.roundCaption = captions[outcome][language?.startsWith('es') ? 1 : 0];
}

export function clearRoundFeedback(stage) {
  delete stage.dataset.roundFeedback;
  delete stage.dataset.roundCaption;
}
