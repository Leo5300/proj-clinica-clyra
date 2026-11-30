// src/testes/entrar.js
//
// Passo repetido nos testes de fluxo: digitar e-mail e senha e tocar em
// Entrar. Fica aqui uma vez so, em vez de copiado em cada teste.
// Nao e um teste (nao termina em .test.js).

import { screen, fireEvent } from '@testing-library/react-native';

export async function entrarNoApp(email, senha) {
  await fireEvent.changeText(screen.getByTestId('campo-email'), email);
  await fireEvent.changeText(screen.getByTestId('campo-senha'), senha);
  await fireEvent.press(screen.getByTestId('botao-entrar'));
}
