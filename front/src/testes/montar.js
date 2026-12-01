// src/testes/montar.js
//
// Passo repetido de todo teste de tela: as telas precisam do tema, da area
// segura e da navegacao em volta. Este arquivo monta tudo isso uma vez so.
// Nao e um teste (nao termina em .test.js), por isso o Jest nao o executa.

import React from 'react';
import { render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { TemaProvider } from '../theme';

const MEDIDAS = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

// Navegacao falsa: as telas chamam goBack, navigate, reset... e o teste
// confere o que foi chamado.
export function criarNavegacao() {
  return {
    goBack: jest.fn(),
    navigate: jest.fn(),
    replace: jest.fn(),
    reset: jest.fn(),
    setOptions: jest.fn(),
    canGoBack: () => true,
    addListener: jest.fn(() => jest.fn()),
  };
}

// Renderiza a tela com tema, area segura e navegacao. Devolve a navegacao
// falsa, para o teste conferir.
export async function montarTela(Tela, props = {}) {
  const navigation = props.navigation ?? criarNavegacao();

  await render(
    <SafeAreaProvider initialMetrics={MEDIDAS}>
      <NavigationContainer>
        <TemaProvider>
          <Tela {...props} navigation={navigation} />
        </TemaProvider>
      </NavigationContainer>
    </SafeAreaProvider>,
  );

  return navigation;
}
