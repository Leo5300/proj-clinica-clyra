import React, { useState, useMemo } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { useTema, fontes } from '../theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Feather } from '@expo/vector-icons';
import { registrarPaciente, ErroDaApi } from '../services/api';
import { manterRegistroAtualizado } from '../services/push';
import { salvarSessao } from '../services/sessao';
import { brParaIso } from '../services/datas';
import {
  ehMaiorDeIdade,
  limparNome,
  MENSAGEM_MENOR_DE_IDADE,
  mascararCpf,
  mascararData,
  normalizarEmail,
  validarCpf,
  validarEmail,
  validarNascimento,
  validarNome,
  validarSenha,
} from '../services/formatos';

// Autocadastro: so cria conta de PACIENTE. Medico e recepcao recebem o
// acesso da clinica. As validacoes daqui sao as mesmas do servidor, para a
// pessoa corrigir antes de enviar -- mas quem decide e o servidor.

const AREA_DE_TOQUE = { top: 11, bottom: 11, left: 11, right: 11 };

// Data completa, valida e de menor de 18: devolve a orientacao. Enquanto a
// data esta incompleta, nao acusa nada.
function erroDeMenorDeIdade(texto) {
  const iso = brParaIso(texto);

  return iso && !validarNascimento(iso) && !ehMaiorDeIdade(iso)
    ? MENSAGEM_MENOR_DE_IDADE
    : null;
}

function Campo({ label, erro, children }) {
  const { cores } = useTema();
  const styles = useMemo(() => criarEstilos(cores), [cores]);
  return (
    <View style={styles.campo}>
      <Text style={styles.label}>{label}</Text>
      {children}
      {erro && <Text style={styles.erroCampo}>{erro}</Text>}
    </View>
  );
}

export default function CriarContaScreen({ navigation }) {
  const { cores } = useTema();
  const styles = useMemo(() => criarEstilos(cores), [cores]);
  const [nome, setNome] = useState('');
  const [cpf, setCpf] = useState('');
  const [nascimento, setNascimento] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [aceite, setAceite] = useState(false);

  const [erros, setErros] = useState({});
  const [erroServidor, setErroServidor] = useState(null);
  const [criando, setCriando] = useState(false);

  // Mexer no campo apaga o erro dele: a mensagem nao fica la depois de
  // corrigida.
  const alterar = (campo, setter) => (valor) => {
    setter(valor);
    setErros((atuais) => ({ ...atuais, [campo]: null }));
  };

  const voltarAoLogin = () => {
    if (navigation.canGoBack()) {
      navigation.goBack();
      return;
    }

    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  const validar = () => {
    const novos = {};
    const nascimentoIso = brParaIso(nascimento);

    const erroNome = validarNome(nome);
    if (erroNome) novos.nome = erroNome;

    const erroCpf = validarCpf(cpf);
    if (erroCpf) novos.cpf = erroCpf;

    if (!nascimentoIso) {
      novos.nascimento = 'Informe uma data válida, no formato dd/mm/aaaa.';
    } else {
      const erroNascimento =
        validarNascimento(nascimentoIso) ?? erroDeMenorDeIdade(nascimento);
      if (erroNascimento) novos.nascimento = erroNascimento;
    }

    const erroEmail = validarEmail(email);
    if (erroEmail) novos.email = erroEmail;

    const erroSenha = validarSenha(senha);
    if (erroSenha) novos.senha = erroSenha;

    if (confirmacao !== senha) {
      novos.confirmacao = 'As duas senhas não conferem.';
    }

    setErros(novos);
    return Object.keys(novos).length === 0 ? nascimentoIso : null;
  };

  const criarConta = async () => {
    setErroServidor(null);

    const nascimentoIso = validar();
    if (!nascimentoIso) return;

    setCriando(true);

    try {
      const dados = await registrarPaciente({
        nome: limparNome(nome),
        cpf,
        dataNascimento: nascimentoIso,
        email: normalizarEmail(email),
        senha,
        aceiteTermos: aceite,
      });

      await salvarSessao(dados.token, dados.usuario);
      // Conta nova neste aparelho: o servidor ja passa a saber para onde
      // avisar. Sem await: push e extra e nao segura a entrada.
      manterRegistroAtualizado();

      navigation.reset({ index: 0, routes: [{ name: 'Home' }] });
    } catch (e) {
      // 400 e 409 trazem a mensagem do servidor, que diz o que fazer
      // (ex.: "Procure a recepção").
      if (e instanceof ErroDaApi && e.mensagem) {
        setErroServidor(e.mensagem);
      } else {
        setErroServidor(
          'Não foi possível criar a conta agora. Verifique se a API está no ar.',
        );
      }
    } finally {
      setCriando(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <TouchableOpacity
          onPress={voltarAoLogin}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          hitSlop={AREA_DE_TOQUE}
        >
          <Feather name="chevron-left" size={26} color={cores.tinta} />
        </TouchableOpacity>
        <Text style={styles.title}>Criar conta</Text>
        <View style={styles.headerSpacer} />
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.form}
          keyboardShouldPersistTaps="handled"
        >
          {erroServidor && (
            <View style={styles.erroTopo}>
              <Feather name="alert-circle" size={14} color={cores.alerta} />
              <Text style={styles.erroTopoTexto}>{erroServidor}</Text>
            </View>
          )}

          <Campo label="Nome completo" erro={erros.nome}>
            <TextInput
              style={styles.input}
              value={nome}
              onChangeText={alterar('nome', setNome)}
              autoCapitalize="words"
            />
          </Campo>

          <Campo label="CPF" erro={erros.cpf}>
            <TextInput
              style={styles.input}
              value={cpf}
              onChangeText={alterar('cpf', (v) => setCpf(mascararCpf(v)))}
              keyboardType="numeric"
              placeholder="000.000.000-00"
              placeholderTextColor={cores.desativado}
              maxLength={14}
            />
          </Campo>

          <Campo label="Data de nascimento" erro={erros.nascimento}>
            <TextInput
              style={styles.input}
              value={nascimento}
              onChangeText={(v) => {
                const texto = mascararData(v);

                setNascimento(texto);
                // Menor de idade fica sabendo assim que termina a data.
                setErros((atuais) => ({
                  ...atuais,
                  nascimento: erroDeMenorDeIdade(texto),
                }));
              }}
              keyboardType="numeric"
              placeholder="dd/mm/aaaa"
              placeholderTextColor={cores.desativado}
              maxLength={10}
            />
          </Campo>

          <Campo label="E-mail" erro={erros.email}>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={alterar('email', setEmail)}
              keyboardType="email-address"
              autoCapitalize="none"
              placeholder="voce@exemplo.com"
              placeholderTextColor={cores.desativado}
            />
          </Campo>

          <Campo label="Senha" erro={erros.senha}>
            <View style={styles.senhaLinha}>
              <TextInput
                style={[styles.input, styles.senhaInput]}
                value={senha}
                onChangeText={alterar('senha', setSenha)}
                secureTextEntry={!mostrarSenha}
                autoCapitalize="none"
                placeholder="Pelo menos 8 caracteres"
                placeholderTextColor={cores.desativado}
              />
              <TouchableOpacity
                style={styles.olho}
                onPress={() => setMostrarSenha((atual) => !atual)}
                accessibilityRole="button"
                accessibilityLabel={mostrarSenha ? 'Ocultar senha' : 'Mostrar senha'}
                hitSlop={AREA_DE_TOQUE}
              >
                <Feather
                  name={mostrarSenha ? 'eye-off' : 'eye'}
                  size={18}
                  color={cores.apoio}
                />
              </TouchableOpacity>
            </View>
          </Campo>

          <Campo label="Confirmar senha" erro={erros.confirmacao}>
            <TextInput
              style={styles.input}
              value={confirmacao}
              onChangeText={alterar('confirmacao', setConfirmacao)}
              secureTextEntry={!mostrarSenha}
              autoCapitalize="none"
            />
          </Campo>

          <TouchableOpacity
            style={styles.aceite}
            onPress={() => setAceite((atual) => !atual)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: aceite }}
          >
            <Feather
              name={aceite ? 'check-square' : 'square'}
              size={20}
              color={aceite ? cores.acao : cores.apoio}
            />
            <Text style={styles.aceiteTexto}>
              Concordo com o uso dos meus dados para o atendimento na clínica,
              conforme a LGPD.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.botao,
              (!aceite || criando) && styles.botaoDesabilitado,
            ]}
            onPress={criarConta}
            disabled={!aceite || criando}
          >
            <Text style={styles.botaoTexto}>
              {criando ? 'Criando conta...' : 'Criar conta'}
            </Text>
          </TouchableOpacity>

          <View style={styles.rodape}>
            <Text style={styles.rodapeTexto}>Já tem conta? </Text>
            <TouchableOpacity onPress={voltarAoLogin}>
              <Text style={styles.rodapeLink}>Entrar</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const criarEstilos = (cores) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: cores.papel },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 14,
    },
    title: { fontSize: 17, fontFamily: fontes.textoForte, color: cores.tinta },
    headerSpacer: { width: 22 },

    form: { padding: 20, paddingBottom: 40 },

    erroTopo: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      backgroundColor: cores.superficie,
      borderWidth: 1,
      borderColor: cores.alerta,
      borderRadius: 12,
      padding: 12,
      marginBottom: 16,
    },
    erroTopoTexto: { fontFamily: fontes.texto, flex: 1, fontSize: 13, color: cores.alerta, lineHeight: 18 },

    campo: { marginBottom: 16 },
    label: {
      fontSize: 12,
      fontFamily: fontes.textoSemi,
      color: cores.apoio,
      marginBottom: 6,
    },
    input: {
      fontFamily: fontes.texto,
      backgroundColor: cores.superficie,
      borderWidth: 1,
      borderColor: cores.linha,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
      fontSize: 14,
      color: cores.tinta,
    },
    erroCampo: { fontFamily: fontes.texto, fontSize: 12, color: cores.alerta, marginTop: 6 },

    senhaLinha: { flexDirection: 'row', alignItems: 'center' },
    senhaInput: { flex: 1, paddingRight: 44 },
    olho: { position: 'absolute', right: 14 },

    aceite: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 10,
      marginTop: 4,
      marginBottom: 8,
      paddingVertical: 6,
    },
    aceiteTexto: { fontFamily: fontes.texto, flex: 1, fontSize: 13, color: cores.tinta, lineHeight: 19 },

    botao: {
      backgroundColor: cores.acao,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: 'center',
      marginTop: 12,
    },
    botaoDesabilitado: { opacity: 0.6 },
    botaoTexto: { color: cores.sobreAcao, fontFamily: fontes.textoForte, fontSize: 14 },

    rodape: { flexDirection: 'row', justifyContent: 'center', marginTop: 22 },
    rodapeTexto: { fontFamily: fontes.texto, color: cores.apoio, fontSize: 13 },
    rodapeLink: { color: cores.link, fontFamily: fontes.textoSemi, fontSize: 13 },
  });
