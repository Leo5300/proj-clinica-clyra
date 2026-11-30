import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Alert,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useTema, fontes } from '../theme';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TopoDeTela } from '../components';
import { Feather } from '@expo/vector-icons';
import {
  buscarMedicos,
  buscarHorarios,
  criarHorario,
  atualizarHorario,
  SessaoExpirada,
  SemPermissao,
  ErroDaApi,
} from '../services/api';
import { useUsuario } from '../services/sessao';
import { especialidadeERegistro } from '../services/profissionais';
import { normalizarHora, validarFaixaDeHorario } from '../services/formatos';
import {
  ATALHOS,
  consultasNaFaixa,
  faixaEmConflito,
  faixasOcupadas,
  opcoesDeFim,
  opcoesDeInicio,
  textoDaDuracao,
} from '../services/faixas';

const diasSemana = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
];

// Na tela os dias aparecem sem "-feira", para caberem em duas linhas.
const diaCurto = (dia) => dia.replace('-feira', '');

// Os horarios sao escolhidos tocando em opcoes, sem digitar: o teclado
// nunca abre, e o que se cruzaria com outro horario nem pode ser tocado.
export default function CadastroHorarioScreen({ navigation, route }) {
  const { cores } = useTema();
  const styles = useMemo(() => criarEstilos(cores), [cores]);
  const horario = route?.params?.horario;

  // O medico cadastra so na propria agenda: nao escolhe medico, e o
  // servidor grava o medicoId dele de qualquer forma.
  const { usuario } = useUsuario();
  const ehMedico = usuario?.perfil === 'medico';

  const original = {
    medicoId: horario?.medicoId ? String(horario.medicoId) : '',
    diaSemana: horario?.diaSemana ?? '',
    horaInicio: normalizarHora(horario?.horaInicio) ?? '',
    horaFim: normalizarHora(horario?.horaFim) ?? '',
  };

  const [diaSemana, setDiaSemana] = useState(original.diaSemana);
  const [horaInicio, setHoraInicio] = useState(original.horaInicio);
  const [horaFim, setHoraFim] = useState(original.horaFim);
  const [medicoId, setMedicoId] = useState(original.medicoId);
  // Qual lista de horas esta aberta: 'inicio', 'fim' ou nenhuma.
  const [aberto, setAberto] = useState(null);

  const [medicos, setMedicos] = useState([]);
  const [carregandoMedicos, setCarregandoMedicos] = useState(true);
  const [horarios, setHorarios] = useState([]);
  const [carregandoHorarios, setCarregandoHorarios] = useState(true);
  const [falhaHorarios, setFalhaHorarios] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const irParaLogin = () => {
    navigation.reset({ index: 0, routes: [{ name: 'Login' }] });
  };

  const carregarMedicos = async () => {
    try {
      setCarregandoMedicos(true);

      const dados = await buscarMedicos();
      setMedicos(dados);
    } catch (e) {
      if (e instanceof SessaoExpirada) {
        irParaLogin();
        return;
      }

      Alert.alert(
        'Erro',
        'Não foi possível carregar os profissionais agora.',
      );
    } finally {
      setCarregandoMedicos(false);
    }
  };

  // Os horarios ja cadastrados servem para mostrar o que esta ocupado. Se
  // a busca falhar, da para salvar mesmo assim: o servidor confere.
  const carregarHorarios = async () => {
    try {
      setFalhaHorarios(false);
      setHorarios(await buscarHorarios());
    } catch (e) {
      if (e instanceof SessaoExpirada) {
        irParaLogin();
        return;
      }

      setFalhaHorarios(true);
    } finally {
      setCarregandoHorarios(false);
    }
  };

  useEffect(() => {
    if (!usuario) return;

    carregarHorarios();

    if (!ehMedico) {
      carregarMedicos();
    }
  }, [usuario, ehMedico]);

  const idDoProfissional = ehMedico ? String(usuario?.vinculoId) : medicoId;
  const medicoSelecionado = medicos.find(
    (medico) => String(medico.id) === medicoId,
  );
  const podeEscolherHora = Boolean(
    idDoProfissional && diaSemana && !carregandoHorarios,
  );

  const ocupadas = faixasOcupadas(horarios, {
    medicoId: idDoProfissional,
    diaSemana,
    ignorarId: horario?.id,
  });
  const faixaCompleta = Boolean(horaInicio && horaFim);
  const conflito =
    faixaCompleta && diaSemana
      ? faixaEmConflito(ocupadas, horaInicio, horaFim)
      : null;

  const mudou =
    !horario ||
    medicoId !== original.medicoId ||
    diaSemana !== original.diaSemana ||
    horaInicio !== original.horaInicio ||
    horaFim !== original.horaFim;

  // O que ainda impede de salvar. O texto aparece embaixo do botao.
  const pendencia =
    !ehMedico && !medicoId
      ? 'Escolha o profissional.'
      : !diaSemana
        ? 'Escolha o dia da semana.'
        : !faixaCompleta
          ? 'Escolha o início e o fim.'
          : conflito
            ? 'Escolha um horário que não cruze com outro.'
            : !mudou
              ? 'Nada foi alterado.'
              : null;

  const escolherInicio = (hora) => {
    setHoraInicio(hora);

    // O fim escolhido antes so continua se ainda fizer sentido.
    if (!opcoesDeFim(ocupadas, hora, horaFim).includes(horaFim)) {
      setHoraFim('');
    }

    setAberto('fim');
  };

  const escolherFim = (hora) => {
    setHoraFim(hora);
    setAberto(null);
  };

  const usarAtalho = (atalho) => {
    setHoraInicio(atalho.horaInicio);
    setHoraFim(atalho.horaFim);
    setAberto(null);
  };

  const salvar = async () => {
    const erroDaFaixa = validarFaixaDeHorario(horaInicio, horaFim);

    if (erroDaFaixa) {
      Alert.alert('Horário inválido', erroDaFaixa);
      return;
    }

    // Id como texto: medicos cadastrados pela API tem id que nao e numero.
    const dados = {
      medicoId: ehMedico ? usuario.vinculoId : medicoId,
      diaSemana,
      horaInicio,
      horaFim,
    };

    // O servidor confere sobreposicao e faixa valida; a tela so mostra o
    // que ele respondeu. Alert nativo, nunca window.alert (nao existe no
    // aparelho).
    try {
      setSalvando(true);

      if (horario) {
        await atualizarHorario(horario.id, dados);
      } else {
        await criarHorario(dados);
      }

      Alert.alert(
        horario ? 'Horário atualizado' : 'Horário cadastrado',
        `${diaSemana}, das ${horaInicio} às ${horaFim}.`,
        [{ text: 'OK', onPress: () => navigation.goBack() }],
      );
    } catch (e) {
      if (e instanceof SessaoExpirada) {
        irParaLogin();
        return;
      }

      if (e instanceof SemPermissao) {
        Alert.alert(
          'Sem permissão',
          e.mensagem ?? 'Você não tem permissão para isso.',
        );
        return;
      }

      Alert.alert(
        'Não foi possível salvar o horário',
        e instanceof ErroDaApi && e.mensagem
          ? e.mensagem
          : 'Confira a internet do celular e tente de novo.',
      );
      // Outra pessoa pode ter cadastrado um horario neste meio tempo.
      carregarHorarios();
    } finally {
      setSalvando(false);
    }
  };

  const renderProfissional = () => {
    if (ehMedico) {
      return (
        <Text style={styles.apoioTexto}>{usuario.nome}</Text>
      );
    }

    if (carregandoMedicos) {
      return (
        <View style={styles.carregando}>
          <ActivityIndicator size="small" color={cores.link} />
          <Text style={styles.carregandoTexto}>
            Carregando profissionais...
          </Text>
        </View>
      );
    }

    // Depois de escolhido, a lista se fecha num cartao com "Trocar".
    if (medicoSelecionado) {
      return (
        <TouchableOpacity
          style={styles.cartaoEscolhido}
          onPress={() => setMedicoId('')}
          accessibilityRole="button"
          accessibilityLabel="Trocar profissional"
        >
          <View style={styles.medicoInfo}>
            <Text style={styles.medicoNome}>{medicoSelecionado.nome}</Text>
            <Text style={styles.medicoDetalhe}>
              {especialidadeERegistro(medicoSelecionado)}
            </Text>
          </View>
          <Text style={styles.trocar}>Trocar</Text>
        </TouchableOpacity>
      );
    }

    return (
      <View style={styles.medicosContainer}>
        {medicos.map((medico) => (
          <TouchableOpacity
            key={String(medico.id)}
            style={styles.medicoButton}
            onPress={() => {
              setMedicoId(String(medico.id));
              setAberto(null);
            }}
            accessibilityRole="button"
            accessibilityLabel={`Profissional ${medico.nome}`}
          >
            <View style={styles.medicoInfo}>
              <Text style={styles.medicoNome}>{medico.nome}</Text>
              <Text style={styles.medicoDetalhe}>
                {especialidadeERegistro(medico)}
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderCampoDeHora = (qual, rotulo, valor, desativado) => (
    <TouchableOpacity
      style={[
        styles.campoHora,
        aberto === qual && styles.campoHoraAberto,
        desativado && styles.desativado,
      ]}
      disabled={desativado}
      onPress={() => setAberto(aberto === qual ? null : qual)}
      accessibilityRole="button"
      accessibilityLabel={`Escolher ${rotulo.toLowerCase()}`}
      accessibilityState={{ disabled: desativado, expanded: aberto === qual }}
    >
      <Text style={styles.campoHoraRotulo}>{rotulo}</Text>
      <Text style={styles.campoHoraValor}>{valor || '--:--'}</Text>
    </TouchableOpacity>
  );

  const renderOpcoesDeHora = () => {
    if (!aberto || !podeEscolherHora) return null;

    const ehInicio = aberto === 'inicio';
    const opcoes = ehInicio
      ? opcoesDeInicio(ocupadas, horaInicio)
      : opcoesDeFim(ocupadas, horaInicio, horaFim).map((hora) => ({
          hora,
          livre: true,
        }));

    return (
      <View style={styles.painel}>
        <Text style={styles.painelTitulo}>
          {ehInicio ? 'Começa às' : 'Termina às'}
        </Text>

        {opcoes.length === 0 && (
          <Text style={styles.apoioTexto}>
            Não há fim possível. Escolha outro início.
          </Text>
        )}

        <View style={styles.grade}>
          {opcoes.map(({ hora, livre }) => {
            const selecionada = hora === (ehInicio ? horaInicio : horaFim);

            return (
              <TouchableOpacity
                key={hora}
                style={[
                  styles.opcaoHora,
                  selecionada && styles.opcaoSelecionada,
                  !livre && styles.opcaoOcupada,
                ]}
                disabled={!livre}
                onPress={() =>
                  ehInicio ? escolherInicio(hora) : escolherFim(hora)
                }
                accessibilityRole="button"
                accessibilityLabel={`${ehInicio ? 'Início' : 'Fim'} às ${hora}${livre ? '' : ', ocupado'}`}
                accessibilityState={{ selected: selecionada, disabled: !livre }}
              >
                <Text
                  style={[
                    styles.opcaoTexto,
                    selecionada && styles.opcaoTextoSelecionado,
                    !livre && styles.opcaoTextoOcupado,
                  ]}
                >
                  {hora}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    );
  };

  const textoDosOcupados = ocupadas
    .map((h) => `${h.horaInicio} às ${h.horaFim}`)
    .join(' e ');

  return (
    <SafeAreaView style={styles.safe} edges={['left', 'right', 'bottom']}>
      <TopoDeTela
        titulo={horario ? 'Editar horário' : 'Novo horário'}
        aoVoltar={() => navigation.goBack()}
      />

      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.label}>Profissional</Text>
        {renderProfissional()}

        <Text style={styles.label}>Dia da semana</Text>
        <View style={styles.diasContainer}>
          {diasSemana.map((dia) => {
            const selecionado = diaSemana === dia;

            return (
              <TouchableOpacity
                key={dia}
                style={[
                  styles.diaButton,
                  selecionado && styles.opcaoSelecionada,
                ]}
                onPress={() => {
                  setDiaSemana(dia);
                  setAberto(null);
                }}
                accessibilityRole="radio"
                accessibilityLabel={dia}
                accessibilityState={{ selected: selecionado }}
              >
                <Text
                  style={[
                    styles.opcaoTexto,
                    selecionado && styles.opcaoTextoSelecionado,
                  ]}
                >
                  {diaCurto(dia)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={styles.label}>Horário</Text>

        {!podeEscolherHora ? (
          <Text style={styles.apoioTexto}>
            {idDoProfissional && diaSemana
              ? 'Carregando a agenda...'
              : 'Escolha o profissional e o dia para ver os horários livres.'}
          </Text>
        ) : (
          <Text style={styles.apoioTexto}>
            {falhaHorarios
              ? 'Não deu para ver a agenda agora. O servidor confere ao salvar.'
              : ocupadas.length
                ? `Já ocupado neste dia: ${textoDosOcupados}.`
                : 'Dia livre para este profissional.'}
          </Text>
        )}

        {podeEscolherHora && (
          <View style={styles.atalhos}>
            {ATALHOS.map((atalho) => {
              const bloqueado = Boolean(
                faixaEmConflito(ocupadas, atalho.horaInicio, atalho.horaFim),
              );
              const selecionado =
                horaInicio === atalho.horaInicio && horaFim === atalho.horaFim;

              return (
                <TouchableOpacity
                  key={atalho.rotulo}
                  style={[
                    styles.atalho,
                    selecionado && !bloqueado && styles.opcaoSelecionada,
                    bloqueado && styles.desativado,
                  ]}
                  disabled={bloqueado}
                  onPress={() => usarAtalho(atalho)}
                  accessibilityRole="button"
                  accessibilityLabel={`Atalho ${atalho.rotulo}`}
                  accessibilityState={{
                    selected: selecionado,
                    disabled: bloqueado,
                  }}
                >
                  <Text
                    style={[
                      styles.atalhoTitulo,
                      selecionado && !bloqueado && styles.opcaoTextoSelecionado,
                    ]}
                  >
                    {atalho.rotulo}
                  </Text>
                  <Text
                    style={[
                      styles.atalhoDetalhe,
                      selecionado && !bloqueado && styles.opcaoTextoSelecionado,
                    ]}
                  >
                    {atalho.horaInicio} às {atalho.horaFim}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        <View style={styles.camposDeHora}>
          {renderCampoDeHora(
            'inicio',
            'Horário inicial',
            horaInicio,
            !podeEscolherHora,
          )}
          {renderCampoDeHora(
            'fim',
            'Horário final',
            horaFim,
            !podeEscolherHora || !horaInicio,
          )}
        </View>

        {renderOpcoesDeHora()}

        {faixaCompleta && diaSemana ? (
          <View style={[styles.resumo, conflito && styles.resumoComErro]}>
            <Feather
              name={conflito ? 'alert-circle' : 'check-circle'}
              size={18}
              color={conflito ? cores.alerta : cores.link}
            />
            <View style={styles.medicoInfo}>
              <Text style={styles.resumoTitulo}>
                {diaSemana}, das {horaInicio} às {horaFim}
              </Text>
              <Text
                style={conflito ? styles.resumoErro : styles.medicoDetalhe}
              >
                {conflito
                  ? `Cruza com o horário de ${conflito.horaInicio} às ${conflito.horaFim}.`
                  : `${textoDaDuracao(horaInicio, horaFim)} · cabem ${consultasNaFaixa(horaInicio, horaFim)} consultas de 30 min`}
              </Text>
            </View>
          </View>
        ) : null}

        <TouchableOpacity
          style={[
            styles.saveButton,
            (salvando || pendencia) && styles.desativado,
          ]}
          onPress={salvar}
          disabled={salvando || Boolean(pendencia)}
          accessibilityRole="button"
          accessibilityState={{ disabled: salvando || Boolean(pendencia) }}
        >
          <Text style={styles.saveText}>
            {salvando
              ? 'Salvando...'
              : horario
                ? 'Salvar alterações'
                : 'Salvar horário'}
          </Text>
        </TouchableOpacity>

        {pendencia ? <Text style={styles.pendencia}>{pendencia}</Text> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const criarEstilos = (cores) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: cores.papel },
    content: { padding: 20, paddingBottom: 40 },
    label: {
      fontSize: 13,
      fontFamily: fontes.textoSemi,
      color: cores.tinta,
      marginBottom: 8,
      marginTop: 18,
    },
    apoioTexto: { fontFamily: fontes.texto, fontSize: 13, color: cores.apoio },
    desativado: { opacity: 0.4 },

    carregando: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: cores.superficie,
      borderWidth: 1,
      borderColor: cores.linha,
      borderRadius: 10,
      padding: 14,
    },
    carregandoTexto: {
      fontFamily: fontes.texto,
      color: cores.apoio,
      fontSize: 13,
    },

    medicosContainer: { gap: 8 },
    medicoButton: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: cores.superficie,
      borderWidth: 1,
      borderColor: cores.linha,
      borderRadius: 12,
      padding: 14,
    },
    cartaoEscolhido: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      backgroundColor: cores.lavandaSuave,
      borderWidth: 1,
      borderColor: cores.acao,
      borderRadius: 12,
      padding: 14,
    },
    medicoInfo: { flex: 1 },
    medicoNome: {
      color: cores.tinta,
      fontSize: 14,
      fontFamily: fontes.textoSemi,
    },
    medicoDetalhe: {
      fontFamily: fontes.texto,
      color: cores.apoio,
      fontSize: 12,
      marginTop: 4,
    },
    trocar: { fontFamily: fontes.textoSemi, fontSize: 13, color: cores.link },

    diasContainer: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    diaButton: {
      width: '31%',
      flexGrow: 1,
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: cores.superficie,
      borderWidth: 1,
      borderColor: cores.linha,
      borderRadius: 12,
    },

    atalhos: { flexDirection: 'row', gap: 8, marginTop: 12 },
    atalho: {
      flex: 1,
      minHeight: 52,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: cores.superficie,
      borderWidth: 1,
      borderColor: cores.linha,
      borderRadius: 12,
      paddingVertical: 8,
    },
    atalhoTitulo: {
      fontFamily: fontes.textoSemi,
      fontSize: 13,
      color: cores.tinta,
    },
    atalhoDetalhe: {
      fontFamily: fontes.texto,
      fontSize: 11,
      color: cores.apoio,
      marginTop: 2,
    },

    camposDeHora: { flexDirection: 'row', gap: 8, marginTop: 12 },
    campoHora: {
      flex: 1,
      backgroundColor: cores.superficie,
      borderWidth: 1,
      borderColor: cores.linha,
      borderRadius: 12,
      paddingVertical: 10,
      paddingHorizontal: 14,
    },
    campoHoraAberto: { borderColor: cores.link, borderWidth: 2 },
    campoHoraRotulo: {
      fontFamily: fontes.texto,
      fontSize: 11,
      color: cores.apoio,
    },
    campoHoraValor: {
      fontFamily: fontes.textoForte,
      fontSize: 20,
      color: cores.tinta,
      marginTop: 2,
    },

    painel: { marginTop: 12 },
    painelTitulo: {
      fontFamily: fontes.textoSemi,
      fontSize: 12,
      color: cores.apoio,
      marginBottom: 8,
    },
    grade: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    opcaoHora: {
      width: 72,
      minHeight: 44,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: cores.superficie,
      borderWidth: 1,
      borderColor: cores.linha,
      borderRadius: 12,
    },
    opcaoSelecionada: {
      backgroundColor: cores.acao,
      borderColor: cores.acao,
    },
    opcaoOcupada: { opacity: 0.35 },
    opcaoTexto: { fontFamily: fontes.texto, fontSize: 14, color: cores.tinta },
    opcaoTextoSelecionado: {
      color: cores.sobreAcao,
      fontFamily: fontes.textoSemi,
    },
    opcaoTextoOcupado: { textDecorationLine: 'line-through' },

    resumo: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      backgroundColor: cores.superficie,
      borderWidth: 1,
      borderColor: cores.linha,
      borderRadius: 12,
      padding: 14,
      marginTop: 18,
    },
    resumoComErro: { borderColor: cores.alerta },
    resumoTitulo: {
      fontFamily: fontes.textoSemi,
      fontSize: 14,
      color: cores.tinta,
    },
    resumoErro: {
      fontFamily: fontes.texto,
      fontSize: 12,
      color: cores.alerta,
      marginTop: 4,
    },

    saveButton: {
      backgroundColor: cores.acao,
      borderRadius: 12,
      paddingVertical: 14,
      alignItems: 'center',
      marginTop: 24,
    },
    saveText: {
      color: cores.sobreAcao,
      fontSize: 14,
      fontFamily: fontes.textoForte,
    },
    pendencia: {
      fontFamily: fontes.texto,
      fontSize: 12,
      color: cores.apoio,
      textAlign: 'center',
      marginTop: 8,
    },
  });
