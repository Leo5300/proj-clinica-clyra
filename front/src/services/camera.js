// src/services/camera.js
//
// Unico ponto do app que conversa com a camera. Nenhuma tela importa
// expo-image-picker diretamente -- mesmo padrao de localizacao.js (GPS),
// bluetooth.js e sessao.js (cofre): o periferico fica atras de um service,
// e a tela fala a linguagem do dominio.
//
// Por que isso importa (Aula 14): com a camera aqui, o teste troca este
// arquivo por um duble que "cancela" ou "nega" sem camera nenhuma. Com a
// biblioteca chamada dentro da tela, nao haveria onde por o duble.

import * as ImagePicker from 'expo-image-picker';

// A pessoa negou a camera. podePerguntarDeNovo diz se ainda adianta pedir
// ou se so os ajustes do aparelho resolvem.
export class CameraNegada extends Error {
  constructor(podePerguntarDeNovo) {
    super('Permissão de câmera negada.');
    this.name = 'CameraNegada';
    this.podePerguntarDeNovo = podePerguntarDeNovo !== false;
  }
}

// O aparelho nao tem camera ou ela nao abriu (emulador, web, camera
// ocupada por outro app).
export class CameraIndisponivel extends Error {
  constructor() {
    super('Câmera indisponível neste aparelho.');
    this.name = 'CameraIndisponivel';
  }
}

// Foto quadrada e leve: vira avatar, nao documento.
const OPCOES = {
  allowsEditing: true,
  aspect: [1, 1],
  quality: 0.6,
};

// Devolve a URI da foto tirada, ou null quando a pessoa fecha a camera sem
// fotografar. Cancelar e resposta valida, nao erro: a tela segue normal.
export async function tirarFoto() {
  let permissao;

  try {
    permissao = await ImagePicker.requestCameraPermissionsAsync();
  } catch (e) {
    throw new CameraIndisponivel();
  }

  if (!permissao.granted) {
    throw new CameraNegada(permissao.canAskAgain);
  }

  let resultado;

  try {
    resultado = await ImagePicker.launchCameraAsync(OPCOES);
  } catch (e) {
    throw new CameraIndisponivel();
  }

  if (resultado.canceled) {
    return null;
  }

  return resultado.assets?.[0]?.uri ?? null;
}
