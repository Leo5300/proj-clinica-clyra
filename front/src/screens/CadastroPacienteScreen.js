import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
  Image,
  StyleSheet,
} from 'react-native';
import { useTema, fontes } from '../theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TopoDeTela } from '../components';
import { Feather } from '@expo/vector-icons';
import {
  criarPaciente,
  atualizarPaciente,
  buscarPaciente,
  SessaoExpirada,
  SemPermissao,
  ErroDaApi,
} from '../services/api';
import { consultarCep } from '../services/viacep';
import { tirarFoto, CameraNegada } from '../services/camera';
import { BANDEIRAS } from '../components/bandeirasDosEstados';
import { brParaIso } from '../services/datas';
import {
  limparNome,
  mascararCep,
  mascararCpf,
  mascararData,
  mascararTelefone,
  normalizarCep,
  normalizarEmail,
  normalizarTelefone,
  normalizarUf,
  UFS,
  validarCep,
  validarCpf,
  validarEmail,
  validarNascimento,
  validarNome,
  validarTelefone,
  validarUf,
} from '../services/formatos';

// Uma tela, tres modos:
//   recepcao (padrao)          -> cadastro e edicao completos;
//   somenteLeitura (medico)    -> so o que o servidor manda ao medico,
//                                 sem editar nada;
//   modo: 'meusDados' (paciente) -> contato e endereco editaveis; nome,
//                                 CPF e nascimento so pela recepcao.

// "1990-04-12" -> "12/04/1990". O servidor guarda AAAA-MM-DD; a pessoa
// le e digita dd/mm/aaaa.
function isoParaBr(iso) {
  const [ano, mes, dia] = String(iso ?? '').split('-');
  return ano && mes && dia ? `${dia}/${mes}/${ano}` : '';
}

function Campo({ label, erro, travado, ...inputProps }) {
  const { cores } = useTema();
  const styles = useMemo(() => criarEstilos(cores), [cores]);
  return (
    <View style={styles.campo}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, travado && styles.inputTravado]}
        placeholderTextColor={cores.desativado}
        editable={!travado}
        {...inputProps}
      />
      {erro && (
        <Text
          style={styles.erroCampo}
          testID={inputProps.testID ? `${inputProps.testID}-erro` : undefined}
        >
          {erro}
        </Text>
      )}
    </View>
  );
}

export default function CadastroPacienteScreen({ navigation, route }) {
  const { cores } = useTema();
  const styles = useMemo(() => criarEstilos(cores), [cores]);
  const somenteLeitura = route.params?.somenteLeitura === true;
  const meusDados = route.params?.modo === 'meusDados';

  // A presença do paciente diferencia a edição do novo cadastro.
  const [paciente, setPaciente] = useState(route.params?.paciente ?? null);
  const [carregando, setCarregando] = useState(meusDados);
  const [erroCarga, setErroCarga] = useState(null);

  const [nome, setNome] = useState(paciente?.nome ?? '');
  const [cpf, setCpf] = useState(paciente?.cpf ?? '');
  const [dataNascimento, setDataNascimento] = useState(
    isoParaBr(paciente?.dataNascimento),
  );
  const [telefone, setTelefone] = useState(paciente?.telefone ?? '');
  const [email, setEmail] = useState(paciente?.email ?? '');

  // Mesmo padrao do medico: em modo edicao comeca com a foto que o
  // paciente ja tem, senao a primeira gravacao apagaria a foto dele.
  const [fotoUri, setFotoUri] = useState(paciente?.fotoUri ?? null);

  // O serviço preenche estes campos, mas eles continuam editáveis à mão.
  const [cep, setCep] = useState(paciente?.cep ?? '');
  const [logradouro, setLogradouro] = useState(
    paciente?.logradouro ?? '',
  );
  const [bairro, setBairro] = useState(paciente?.bairro ?? '');
  const [cidade, setCidade] = useState(paciente?.cidade ?? '');
  const [uf, setUf] = useState(paciente?.uf ?? '');

  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);
  const [buscandoCep, setBuscandoCep] = useState(false);

  // Uma falha no ViaCEP não pode impedir o cadastro manual.
  const [avisoCep, setAvisoCep] = useState(null);

  const irParaLogin = () => {
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  const preencher = (dados) => {
    setPaciente(dados);
    setNome(dados.nome ?? '');
    setCpf(dados.cpf ?? '');
    setDataNascimento(isoParaBr(dados.dataNascimento));
    setTelefone(dados.telefone ?? '');
    setEmail(dados.email ?? '');
    setFotoUri(dados.fotoUri ?? null);
    setCep(dados.cep ?? '');
    setLogradouro(dados.logradouro ?? '');
    setBairro(dados.bairro ?? '');
    setCidade(dados.cidade ?? '');
    setUf(dados.uf ?? '');
  };

  // "Meus dados" sempre vem do servidor: o que esta no aparelho pode
  // estar desatualizado (a recepcao pode ter corrigido algo).
  const carregarMeusDados = async () => {
    setCarregando(true);
    setErroCarga(null);

    try {
      preencher(await buscarPaciente(route.params?.pacienteId));
    } catch (e) {
      if (e instanceof SessaoExpirada) {
        irParaLogin();
        return;
      }

      setErroCarga(
        e instanceof SemPermissao
          ? e.mensagem ?? 'Você não tem permissão para isso.'
          : 'Não foi possível carregar seus dados agora.',
      );
    } finally {
      setCarregando(false);
    }
  };

  useEffect(() => {
    if (meusDados) carregarMeusDados();
  }, []);

  // A consulta acontece ao sair do campo para não chamar o serviço
  // externo a cada número digitado.
  const buscarEnderecoPorCep = async () => {
    const apenasNumeros = cep.replace(/\D/g, '');

    if (apenasNumeros.length === 0) {
      setAvisoCep(null);
      return;
    }

    if (apenasNumeros.length !== 8) {
      setAvisoCep('CEP deve ter 8 dígitos.');
      return;
    }

    setAvisoCep(null);
    setBuscandoCep(true);

    try {
      const endereco = await consultarCep(apenasNumeros);

      setLogradouro(endereco.logradouro);
      setBairro(endereco.bairro);
      setCidade(endereco.cidade);
      setUf(endereco.uf);
    } catch (e) {
      setAvisoCep(
        `${e.message} Você pode preencher o endereço manualmente.`,
      );
    } finally {
      setBuscandoCep(false);
    }
  };

  // A camera fica no service (camera.js). Negar, cancelar ou nao ter
  // camera sao respostas validas: o cadastro continua sem foto.
  const escolherFoto = async () => {
    try {
      const uri = await tirarFoto();

      // null: fechou a camera sem fotografar. Nada muda no formulario.
      if (uri) setFotoUri(uri);
    } catch (e) {
      Alert.alert(
        e instanceof CameraNegada ? 'Câmera não liberada' : 'Câmera indisponível',
        e instanceof CameraNegada
          ? 'Sem permissão de câmera não é possível tirar a foto. Você pode cadastrar o paciente normalmente sem ela.'
          : 'Não foi possível abrir a câmera deste aparelho. Você pode cadastrar o paciente normalmente sem ela.',
      );
    }
  };

  // Validar aqui poupa a viagem ate o servidor e mostra o erro embaixo do
  // campo. Contato e endereco sao opcionais, mas, se vierem preenchidos,
  // precisam estar certos.
  const validar = () => {
    const novos = {};

    if (!meusDados) {
      const erroNome = validarNome(nome);
      if (erroNome) novos.nome = erroNome;

      const erroCpf = validarCpf(cpf);
      if (erroCpf) novos.cpf = erroCpf;

      const nascimentoIso = brParaIso(dataNascimento);
      const erroNascimento = nascimentoIso
        ? validarNascimento(nascimentoIso)
        : 'Informe uma data válida, no formato dd/mm/aaaa.';
      if (erroNascimento) novos.dataNascimento = erroNascimento;
    }

    const opcionais = [
      ['telefone', telefone, validarTelefone],
      ['email', email, validarEmail],
      ['cep', cep, validarCep],
      ['uf', uf, validarUf],
    ];

    opcionais.forEach(([campo, valor, validador]) => {
      const erroDoCampo = valor.trim() ? validador(valor) : null;
      if (erroDoCampo) novos[campo] = erroDoCampo;
    });

    setErros(novos);
    return Object.keys(novos).length === 0;
  };

  const salvar = async () => {
    if (!validar()) return;

    const dados = {
      nome: limparNome(nome),
      // Sempre com a mascara, mesmo que o cadastro antigo nao tivesse.
      cpf: mascararCpf(cpf),
      dataNascimento: brParaIso(dataNascimento) ?? paciente?.dataNascimento,
      telefone: telefone.trim() ? normalizarTelefone(telefone) : '',
      email: normalizarEmail(email),
      cep: cep.trim() ? normalizarCep(cep) : '',
      logradouro: logradouro.trim(),
      bairro: bairro.trim(),
      cidade: cidade.trim(),
      uf: normalizarUf(uf),
      // Mesma divida tecnica consciente do medico: e a URI local do
      // cache do aparelho, nao a imagem em si. Subir a imagem de
      // verdade exige POST com upload de arquivo, fora do escopo desta
      // aula.
      fotoUri,
    };

    setSalvando(true);

    try {
      if (paciente) {
        await atualizarPaciente(paciente.id, dados);
      } else {
        await criarPaciente(dados);
      }

      // A navegação só acontece depois que o servidor confirma a gravação.
      Alert.alert(
        'Sucesso',
        meusDados
          ? 'Seus dados foram atualizados.'
          : paciente
            ? 'Paciente atualizado.'
            : 'Paciente cadastrado.',
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (e) {
      if (e instanceof SessaoExpirada) {
        irParaLogin();
        return;
      }

      Alert.alert(
        'Erro',
        e instanceof ErroDaApi && e.mensagem
          ? e.mensagem
          : 'Não foi possível salvar o paciente agora.',
      );
    } finally {
      setSalvando(false);
    }
  };

  const titulo = somenteLeitura
    ? 'Paciente'
    : meusDados
      ? 'Meus dados'
      : paciente
        ? 'Editar paciente'
        : 'Novo paciente';

  const renderFoto = () => {
    // Leitura: so a foto (ou o espaco dela), sem camera.
    if (somenteLeitura) {
      return (
        <View style={styles.fotoBloco}>
          {fotoUri ? (
            <Image source={{ uri: fotoUri }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarVazio]}>
              <Feather name="user" size={26} color={cores.apoio} />
            </View>
          )}
        </View>
      );
    }

    return (
      <View style={styles.fotoBloco}>
        <TouchableOpacity
          style={styles.avatarWrap}
          onPress={escolherFoto}
          accessibilityRole="button"
          accessibilityLabel={fotoUri ? 'Trocar foto' : 'Adicionar foto'}
          testID="botao-foto"
        >
          {fotoUri ? (
            <Image
              source={{ uri: fotoUri }}
              style={styles.avatar}
            />
          ) : (
            <View style={[styles.avatar, styles.avatarVazio]}>
              <Feather
                name="camera"
                size={26}
                color={cores.apoio}
              />
            </View>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={escolherFoto}>
          <Text style={styles.fotoLink}>
            {fotoUri ? 'Trocar foto' : 'Adicionar foto'}
          </Text>
        </TouchableOpacity>

        {fotoUri && (
          <TouchableOpacity onPress={() => setFotoUri(null)}>
            <Text style={styles.fotoRemover}>Remover foto</Text>
          </TouchableOpacity>
        )}

        <Text style={styles.fotoOpcional}>
          A foto é opcional.
        </Text>
      </View>
    );
  };

  const renderSomenteLeitura = () => (
    <>
      {renderFoto()}
      <Campo label="Nome" value={nome} travado />
      {dataNascimento ? (
        <Campo label="Data de nascimento" value={dataNascimento} travado />
      ) : null}
      {telefone ? <Campo label="Telefone" value={telefone} travado /> : null}
    </>
  );

  const renderFormulario = () => (
    <>
      {renderFoto()}

      <Campo
        label="Nome"
        testID="campo-nome"
        value={nome}
        onChangeText={setNome}
        erro={erros.nome}
        travado={meusDados}
      />

      <Campo
        label="CPF"
        testID="campo-cpf"
        value={cpf}
        onChangeText={(valor) => setCpf(mascararCpf(valor))}
        keyboardType="numeric"
        maxLength={14}
        placeholder="000.000.000-00"
        erro={erros.cpf}
        travado={meusDados}
      />

      <Campo
        label="Data de nascimento"
        testID="campo-nascimento"
        value={dataNascimento}
        onChangeText={(valor) => setDataNascimento(mascararData(valor))}
        keyboardType="numeric"
        placeholder="dd/mm/aaaa"
        maxLength={10}
        erro={erros.dataNascimento}
        travado={meusDados}
      />

      {meusDados && (
        <Text style={styles.notaTravada}>
          Para alterar estes dados, fale com a recepção.
        </Text>
      )}

      <Campo
        label="Telefone"
        value={telefone}
        onChangeText={(valor) => setTelefone(mascararTelefone(valor))}
        keyboardType="phone-pad"
        maxLength={15}
        placeholder="(00) 00000-0000"
        erro={erros.telefone}
      />

      <Campo
        label={meusDados ? 'E-mail de contato' : 'E-mail'}
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        erro={erros.email}
      />

      <Text style={styles.secao}>Endereço</Text>

      <View style={styles.campo}>
        <Text style={styles.label}>CEP</Text>

        <View style={styles.cepLinha}>
          <TextInput
            style={[styles.input, styles.cepInput]}
            placeholderTextColor={cores.desativado}
            value={cep}
            onChangeText={(valor) => setCep(mascararCep(valor))}
            onBlur={buscarEnderecoPorCep}
            keyboardType="numeric"
            maxLength={9}
            placeholder="00000-000"
          />

          {buscandoCep && (
            <ActivityIndicator
              color={cores.link}
              style={styles.cepSpinner}
            />
          )}
        </View>
      </View>

      {erros.cep && <Text style={styles.erroCampo}>{erros.cep}</Text>}

      {avisoCep && (
        <View style={styles.aviso}>
          <Feather
            name="info"
            size={14}
            color={cores.lavanda}
          />
          <Text style={styles.avisoTexto}>{avisoCep}</Text>
        </View>
      )}

      <Campo
        label="Logradouro"
        value={logradouro}
        onChangeText={setLogradouro}
      />

      <Campo
        label="Bairro"
        value={bairro}
        onChangeText={setBairro}
      />

      <Campo
        label="Cidade"
        value={cidade}
        onChangeText={setCidade}
      />

      <View style={styles.campo}>
        <Text style={styles.label}>UF</Text>

        <View style={styles.ufLista}>
          {UFS.map((sigla) => {
            const selecionada = uf === sigla;

            return (
              <TouchableOpacity
                key={sigla}
                style={[
                  styles.ufOpcao,
                  selecionada && styles.ufOpcaoSelecionada,
                ]}
                // Tocar de novo desmarca: a UF e opcional.
                onPress={() => setUf(selecionada ? '' : sigla)}
                accessibilityRole="radio"
                accessibilityState={{ selected: selecionada }}
                accessibilityLabel={`UF ${sigla}`}
              >
                {/* Em cima da sigla, para as duas letras nao sumirem. */}
                {selecionada && (
                  <Image
                    source={BANDEIRAS[sigla]}
                    style={styles.ufBandeira}
                    resizeMode="contain"
                    fadeDuration={0}
                    accessible={false}
                  />
                )}
                <Text
                  style={[
                    styles.ufTexto,
                    selecionada && styles.ufTextoSelecionado,
                  ]}
                >
                  {sigla}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {erros.uf && <Text style={styles.erroCampo}>{erros.uf}</Text>}
      </View>

      <TouchableOpacity
        style={[
          styles.salvarBtn,
          salvando && styles.salvarBtnDisabled,
        ]}
        onPress={salvar}
        disabled={salvando}
        testID="botao-salvar"
      >
        <Text style={styles.salvarText}>
          {salvando ? 'Salvando...' : 'Salvar'}
        </Text>
      </TouchableOpacity>

      <Text style={styles.creditos}>
        Dados de endereço fornecidos por ViaCEP.
      </Text>
    </>
  );

  const renderConteudo = () => {
    if (carregando) {
      return <ActivityIndicator color={cores.link} style={styles.indicador} />;
    }

    if (erroCarga) {
      return (
        <View>
          <Text style={styles.erroTexto}>{erroCarga}</Text>
          <TouchableOpacity style={styles.salvarBtn} onPress={carregarMeusDados}>
            <Text style={styles.salvarText}>Tentar novamente</Text>
          </TouchableOpacity>
        </View>
      );
    }

    return somenteLeitura ? renderSomenteLeitura() : renderFormulario();
  };

  return (
    <SafeAreaView
      style={styles.safe}
      edges={['left', 'right', 'bottom']}
      testID="tela-cadastro-paciente"
    >
      <TopoDeTela titulo={titulo} aoVoltar={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={styles.form}>
        {renderConteudo()}
      </ScrollView>
    </SafeAreaView>
  );
}

const criarEstilos = (cores) =>
  StyleSheet.create({
    safe: {
      flex: 1,
      backgroundColor: cores.papel,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 20,
      paddingVertical: 14,
    },
    title: {
      fontSize: 17,
      fontFamily: fontes.textoForte,
      color: cores.tinta,
    },
    headerSpacer: {
      width: 22,
    },
    form: {
      padding: 20,
      paddingBottom: 40,
    },
    indicador: { marginTop: 40 },
    erroTexto: { fontFamily: fontes.texto, fontSize: 14, color: cores.alerta, marginBottom: 6 },
    fotoBloco: { alignItems: 'center', marginBottom: 24 },
    avatarWrap: { marginBottom: 8 },
    avatar: { width: 110, height: 110, borderRadius: 55 },
    avatarVazio: {
      backgroundColor: cores.superficie,
      borderWidth: 1,
      borderColor: cores.linha,
      alignItems: 'center',
      justifyContent: 'center',
    },
    fotoLink: {
      fontSize: 13,
      fontFamily: fontes.textoSemi,
      color: cores.link,
      marginBottom: 4,
    },
    fotoRemover: { fontFamily: fontes.texto, fontSize: 12, color: cores.apoio, marginBottom: 4 },
    fotoOpcional: { fontFamily: fontes.texto, fontSize: 11, color: cores.apoio },
    campo: {
      marginBottom: 16,
    },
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
    inputTravado: {
      backgroundColor: cores.superficie2,
      color: cores.apoio,
    },
    erroCampo: { fontFamily: fontes.texto, fontSize: 12, color: cores.alerta, marginTop: 6 },
    ufLista: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    // Tamanho igual com ou sem bandeira: a grade nao pula ao tocar.
    ufOpcao: {
      width: 52,
      minHeight: 58,
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
      backgroundColor: cores.superficie,
      borderWidth: 1,
      borderColor: cores.linha,
      borderRadius: 12,
    },
    ufBandeira: { width: 32, height: 22 },
    ufOpcaoSelecionada: {
      backgroundColor: cores.lavandaSuave,
      borderColor: cores.acao,
    },
    ufTexto: { fontFamily: fontes.texto, fontSize: 14, color: cores.tinta },
    ufTextoSelecionado: { color: cores.link, fontFamily: fontes.textoForte },
    notaTravada: {
      fontFamily: fontes.texto,
      fontSize: 12,
      color: cores.apoio,
      marginTop: -6,
      marginBottom: 16,
    },
    secao: {
      fontSize: 12,
      fontFamily: fontes.textoForte,
      letterSpacing: 0.8,
      textTransform: 'uppercase',
      color: cores.apoio,
      marginTop: 8,
      marginBottom: 14,
    },
    cepLinha: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    cepInput: {
      flex: 1,
    },
    cepSpinner: {
      marginLeft: 12,
    },
    aviso: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      backgroundColor: cores.lavandaSuave,
      borderRadius: 10,
      padding: 12,
      marginBottom: 16,
      marginTop: -4,
    },
    avisoTexto: {
      fontFamily: fontes.texto,
      flex: 1,
      fontSize: 12,
      color: cores.tinta,
      lineHeight: 17,
    },
    salvarBtn: {
      backgroundColor: cores.acao,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: 'center',
      marginTop: 8,
    },
    salvarBtnDisabled: {
      opacity: 0.6,
    },
    salvarText: {
      color: cores.sobreAcao,
      fontFamily: fontes.textoForte,
      fontSize: 14,
    },
    creditos: {
      fontFamily: fontes.texto,
      fontSize: 10,
      color: cores.apoio,
      textAlign: 'center',
      marginTop: 16,
    },
  });
