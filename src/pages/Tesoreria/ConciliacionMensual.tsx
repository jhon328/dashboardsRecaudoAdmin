import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  MenuItem,
  Paper,
  Snackbar,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from "@mui/material";
import CalendarMonthOutlinedIcon from "@mui/icons-material/CalendarMonthOutlined";
import CloseIcon from "@mui/icons-material/Close";
import HeaderDis from "../../components/layout/HeaderDis";

type TipoRecaudo = "CUPO_CREDITO" | "BRE_B" | "EFECTIVO" | "DIGITAL" | "CORRESPONSAL" | "MICROCREDITO";
type FiltroPago = "TODOS" | "CUPO_CREDITO" | "BRE_B" | "EFECTIVO";
type DestinoConsignacion = "ALPINA" | "MI_CUENTA";

interface ConciliacionMensualProps {
  modoSurtialimentos?: boolean;
}

interface SolicitudConsignacion {
  tipo: "GENERAL" | "FILA";
  titulo: string;
  subtitulo: string;
  monto: number;
  fechaKey?: string;
}

interface RegistroConciliacion {
  id: number;
  recaudo: number;
  totalARecaudar?: number;
  mercanciaDevuelta?: number;
  codigo: string;
  fecha: string;
  hora: string;
  usuario?: string;
  clienteId: string;
  cedula: string;
  nombres: string;
  apellidos: string;
  comercio: string;
  departamento: string;
  ciudad: string;
  empresa: string;
  codigoProducto: string;
  cantidad: number;
  placa: string;
  transportista: string;
  ruta: string;
  cupoCredito?: number;
  transferenciaBreB?: number;
  efectivo?: number;
  tipoRecaudo: TipoRecaudo;
}

const datosDemo: RegistroConciliacion[] = [
  {
    id: 1,
    recaudo: 330000,
    totalARecaudar: 330000,
    mercanciaDevuelta: 0,
    codigo: "FAC-1001",
    fecha: "30/09/2026",
    hora: "08:15:00",
    usuario: "carlos.recaudo",
    clienteId: "8100007756",
    cedula: "1001001001",
    nombres: "Carlos",
    apellidos: "Gómez Pérez",
    comercio: "Tienda La Esperanza",
    departamento: "Valle del Cauca",
    ciudad: "Cali",
    empresa: "SURTIALIMENTOS",
    codigoProducto: "PL-001",
    cantidad: 1,
    placa: "ABC123",
    transportista: "3001234567",
    ruta: "Ruta 1",
    cupoCredito: 200000,
    transferenciaBreB: 130000,
    efectivo: 0,
    tipoRecaudo: "CUPO_CREDITO",
  },
  {
    id: 2,
    recaudo: 120000,
    totalARecaudar: 120000,
    mercanciaDevuelta: 0,
    codigo: "FAC-1002",
    fecha: "30/09/2026",
    hora: "09:20:00",
    usuario: "carlos.recaudo",
    clienteId: "8100163222",
    cedula: "1001001002",
    nombres: "María",
    apellidos: "Rodríguez López",
    comercio: "Supermercado El Sol",
    departamento: "Valle del Cauca",
    ciudad: "Cali",
    empresa: "SURTIALIMENTOS",
    codigoProducto: "PL-001",
    cantidad: 1,
    placa: "ABC123",
    transportista: "3001234567",
    ruta: "Ruta 1",
    cupoCredito: 0,
    transferenciaBreB: 0,
    efectivo: 120000,
    tipoRecaudo: "EFECTIVO",
  },
];

interface ResumenDiario {
  fecha: string;
  usuario?: string;
  totalARecaudar: number;
  totalMercanciaDevuelta: number;
  recaudo: number;
  totalRecaudado?: number;
  totalCupoCredito: number;
  totalTransferenciaBreB: number;
  totalEfectivo: number;
  registros: RegistroConciliacion[];
}

const formatearMiles = (numero: number) =>
  new Intl.NumberFormat("es-CO", {
    maximumFractionDigits: 0,
  }).format(Number(numero || 0));

const formatearFecha = (fecha: string) => {
  if (!fecha) return "";
  const [dia, mes, ano] = fecha.split("/");
  return `${ano}-${mes}-${dia}`;
};

function ConciliacionMensual({ modoSurtialimentos = false }: ConciliacionMensualProps) {
  const navigate = useNavigate();
  const esSurtialimentos =
    modoSurtialimentos || sessionStorage.getItem("rol") === "surtialimentos";

  const [mesAnoSeleccionado, setMesAnoSeleccionado] = useState("");
  const [distribuidorSeleccionado, setDistribuidorSeleccionado] =
    useState(esSurtialimentos ? "SURTIALIMENTOS" : "");
  const [tipoPagoSeleccionado, setTipoPagoSeleccionado] =
    useState<FiltroPago>("TODOS");
  const [solicitudConsignacion, setSolicitudConsignacion] =
    useState<SolicitudConsignacion | null>(null);
  const [consignacionesPorFecha, setConsignacionesPorFecha] =
    useState<Record<string, DestinoConsignacion>>({});
  const [consignacionGeneral, setConsignacionGeneral] =
    useState<DestinoConsignacion | null>(null);
  const [mensajeConfirmacion, setMensajeConfirmacion] = useState("");

  const confirmarConsignacion = (destino: DestinoConsignacion) => {
    if (!solicitudConsignacion) return;

    const textoDestino =
      destino === "ALPINA" ? "Alpina" : "Mi cuenta";

    if (solicitudConsignacion.tipo === "GENERAL") {
      setConsignacionGeneral(destino);
    } else if (solicitudConsignacion.fechaKey) {
      const key = solicitudConsignacion.fechaKey;
      setConsignacionesPorFecha((prev) => ({
        ...prev,
        [key]: destino,
      }));
    }

    setMensajeConfirmacion(
      `Consignación a ${textoDestino} por $ ${formatearMiles(
        solicitudConsignacion.monto
      )} registrada correctamente.`
    );
    setSolicitudConsignacion(null);
  };

  const filas = useMemo<ResumenDiario[]>(() => {
    if (!mesAnoSeleccionado || !distribuidorSeleccionado) {
      return [];
    }

    const registrosFiltrados = datosDemo.filter((fila) => {
      const [, mes, ano] = fila.fecha.split("/");

      const coincideMes = `${ano}-${mes}` === mesAnoSeleccionado;
      const coincideDistribuidor =
        fila.empresa === distribuidorSeleccionado;

      let coincidePago = true;
      if (tipoPagoSeleccionado === "CUPO_CREDITO") {
        coincidePago =
          (fila.cupoCredito || 0) > 0 || fila.tipoRecaudo === "CUPO_CREDITO";
      } else if (tipoPagoSeleccionado === "BRE_B") {
        coincidePago =
          (fila.transferenciaBreB || 0) > 0 || fila.tipoRecaudo === "BRE_B";
      } else if (tipoPagoSeleccionado === "EFECTIVO") {
        coincidePago =
          (fila.efectivo || 0) > 0 || fila.tipoRecaudo === "EFECTIVO";
      }

      return coincideMes && coincideDistribuidor && coincidePago;
    });

    const agrupados = registrosFiltrados.reduce<
      Record<string, ResumenDiario>
    >((acumulado, fila) => {
      if (!acumulado[fila.fecha]) {
        acumulado[fila.fecha] = {
          fecha: fila.fecha,
          usuario: fila.usuario || "carlos.recaudo",
          totalARecaudar: 0,
          totalMercanciaDevuelta: 0,
          recaudo: 0,
          totalCupoCredito: 0,
          totalTransferenciaBreB: 0,
          totalEfectivo: 0,
          registros: [],
        };
      }

      const devuelto = Number(fila.mercanciaDevuelta || 0);

      acumulado[fila.fecha].totalMercanciaDevuelta += devuelto;
      acumulado[fila.fecha].totalCupoCredito += Number(fila.cupoCredito || 0);
      acumulado[fila.fecha].totalTransferenciaBreB += Number(fila.transferenciaBreB || 0);
      acumulado[fila.fecha].totalEfectivo += Number(
        fila.efectivo ?? (fila.tipoRecaudo === "EFECTIVO" ? fila.recaudo : 0)
      );

      acumulado[fila.fecha].registros.push(fila);

      return acumulado;
    }, {});

    return Object.values(agrupados).map((item) => {
      // El total recaudado es la suma de Cupo Crédito Banco + Transferencia Bre-B + Efectivo
      // Consignaciones Corresponsal Bancarios queda comentado y ya no se tiene en cuenta
      const recaudoReal =
        item.totalCupoCredito +
        item.totalTransferenciaBreB +
        item.totalEfectivo;

      const valorTotalARecaudar = recaudoReal + item.totalMercanciaDevuelta;

      const valorTotal =
        tipoPagoSeleccionado === "TODOS"
          ? recaudoReal
          : tipoPagoSeleccionado === "CUPO_CREDITO"
            ? item.totalCupoCredito
            : tipoPagoSeleccionado === "BRE_B"
              ? item.totalTransferenciaBreB
              : item.totalEfectivo;

      return {
        ...item,
        recaudo: valorTotal,
        totalRecaudado: recaudoReal,
        totalARecaudar:
          tipoPagoSeleccionado === "TODOS" ? valorTotalARecaudar : valorTotal,
      };
    }).sort((a, b) =>
      formatearFecha(b.fecha).localeCompare(formatearFecha(a.fecha))
    );
  }, [
    mesAnoSeleccionado,
    distribuidorSeleccionado,
    tipoPagoSeleccionado,
  ]);

  const totalFiltrado = useMemo(
    () => filas.reduce((total, fila) => total + fila.recaudo, 0),
    [filas]
  );

  const totalMesMercanciaDevuelta = useMemo(
    () => filas.reduce((total, fila) => total + fila.totalMercanciaDevuelta, 0),
    [filas]
  );

  // El total a recaudar incluye lo recaudado más la mercancía devuelta
  const totalMesARecaudar = useMemo(
    () =>
      tipoPagoSeleccionado === "TODOS"
        ? totalFiltrado + totalMesMercanciaDevuelta
        : totalFiltrado,
    [totalFiltrado, totalMesMercanciaDevuelta, tipoPagoSeleccionado]
  );

  const totalMesCupoCredito = useMemo(
    () => filas.reduce((total, fila) => total + fila.totalCupoCredito, 0),
    [filas]
  );

  const totalMesTransferenciaBreB = useMemo(
    () => filas.reduce((total, fila) => total + fila.totalTransferenciaBreB, 0),
    [filas]
  );

  const totalMesEfectivo = useMemo(
    () => filas.reduce((total, fila) => total + fila.totalEfectivo, 0),
    [filas]
  );

  const verDetalle = (fila: ResumenDiario) => {
    const primerRegistro = fila.registros[0];

    localStorage.setItem(
      "detalle-conciliacion-mensual",
      JSON.stringify({
        fecha: fila.fecha,
        usuario: primerRegistro?.usuario || fila.usuario || "carlos.recaudo",
        recaudo: fila.recaudo,
        totalARecaudar: fila.totalARecaudar,
        totalMercanciaDevuelta: fila.totalMercanciaDevuelta,
        totalCupoCredito: fila.totalCupoCredito,
        totalTransferenciaBreB: fila.totalTransferenciaBreB,
        totalEfectivo: fila.totalEfectivo,
        distribuidor: distribuidorSeleccionado,
        tipoPago: tipoPagoSeleccionado,
        codigo: primerRegistro?.codigo || "N/A",
        hora: primerRegistro?.hora || "N/A",
        clienteId: primerRegistro?.clienteId || "N/A",
        cedula: primerRegistro?.cedula || "N/A",
        nombres: primerRegistro?.nombres || "N/A",
        apellidos: primerRegistro?.apellidos || "",
        comercio: primerRegistro?.comercio || "N/A",
        departamento: primerRegistro?.departamento || "N/A",
        ciudad: primerRegistro?.ciudad || "N/A",
        empresa: primerRegistro?.empresa || "N/A",
        codigoProducto: primerRegistro?.codigoProducto || "N/A",
        cantidad: primerRegistro?.cantidad || 0,
        placa: primerRegistro?.placa || "N/A",
        transportista: primerRegistro?.transportista || "N/A",
        ruta: primerRegistro?.ruta || "N/A",
        registros: fila.registros,
      })
    );

    navigate("/detalle-conciliacion-mensual");
  };

  return (
    <Box sx={{ minHeight: "100vh", width: "100%", bgcolor: "#fff" }}>
      <HeaderDis />

      <Box
        component="main"
        sx={{ width: "100%", px: { xs: 1.5, sm: 2, md: 2.5 }, py: 3, boxSizing: "border-box" }}
      >
        <Typography
          component="h1"
          sx={{ fontSize: 24, fontWeight: 800, color: "#000", mb: 3 }}
        >
          {esSurtialimentos ? "Conciliación Surtialimentos" : "Conciliación Mensual"}
        </Typography>

        <Box
          sx={{
            display: "flex",
            alignItems: "flex-start",
            gap: 2,
            mb: 3,
            width: "100%",
            flexWrap: "wrap",
          }}
        >
          <TextField
            label="Mes y Año"
            type="month"
            value={mesAnoSeleccionado}
            onChange={(event) => setMesAnoSeleccionado(event.target.value)}
            size="small"
            slotProps={{ inputLabel: { shrink: true } }}
            sx={{ width: { xs: "100%", sm: 200 } }}
          />

          {!esSurtialimentos && (
            <TextField
              select
              label="Distribuidor"
              value={distribuidorSeleccionado}
              onChange={(event) => setDistribuidorSeleccionado(event.target.value)}
              size="small"
              sx={{ width: { xs: "100%", sm: 220 } }}
            >
              <MenuItem value="SURTIALIMENTOS">SURTIALIMENTOS</MenuItem>
              <MenuItem value="SUPER80">SUPER80</MenuItem>
            </TextField>
          )}

          <TextField
            select
            label="Tipo de pago"
            value={tipoPagoSeleccionado}
            onChange={(event) =>
              setTipoPagoSeleccionado(event.target.value as FiltroPago)
            }
            size="small"
            sx={{ width: { xs: "100%", sm: 260 } }}
          >
            <MenuItem value="TODOS">Todos los pagos</MenuItem>
            <MenuItem value="CUPO_CREDITO">Cupo Crédito Banco</MenuItem>
            <MenuItem value="BRE_B">Transferencia Bre-B</MenuItem>
            {/* <MenuItem value="CORRESPONSAL">Consignaciones corresponsal bancarios</MenuItem> */}
            <MenuItem value="EFECTIVO">Pagos en efectivo</MenuItem>
          </TextField>
        </Box>

        {!mesAnoSeleccionado && (
          <Paper
            elevation={0}
            sx={{
              minHeight: 150,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 1,
              border: "1px solid #f1f5f9",
              borderRadius: 2,
            }}
          >
            <CalendarMonthOutlinedIcon sx={{ color: "#9ca3af" }} />
            <Typography sx={{ color: "#9ca3af", fontSize: 14 }}>
              Seleccione un mes y un año
            </Typography>
          </Paper>
        )}

        {mesAnoSeleccionado && !distribuidorSeleccionado && (
          <Paper
            elevation={0}
            sx={{
              minHeight: 120,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid #f1f5f9",
              borderRadius: 2,
            }}
          >
            <Typography sx={{ color: "#9ca3af", fontSize: 14 }}>
              Seleccione un distribuidor.
            </Typography>
          </Paper>
        )}

        {mesAnoSeleccionado && distribuidorSeleccionado && filas.length === 0 && (
          <Paper
            elevation={0}
            sx={{
              minHeight: 120,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              border: "1px solid #f1f5f9",
              borderRadius: 2,
              p: 2,
            }}
          >
            <Typography sx={{ color: "#9ca3af", fontSize: 14, textAlign: "center" }}>
              No hay datos para el mes, distribuidor y tipo de pago seleccionados.
            </Typography>
          </Paper>
        )}

        {mesAnoSeleccionado && distribuidorSeleccionado && filas.length > 0 && (
          <>
            <Paper
              elevation={0}
              sx={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 2,
                flexWrap: "wrap",
                p: 2,
                mb: 2,
                border: "1px solid #e5e7eb",
                borderRadius: 2,
              }}
            >
              <Box>
                <Typography sx={{ fontSize: 13, color: "#6b7280" }}>
                  {tipoPagoSeleccionado === "TODOS"
                    ? "Total recaudado"
                    : tipoPagoSeleccionado === "CUPO_CREDITO"
                      ? "Total Cupo Crédito Banco"
                      : tipoPagoSeleccionado === "BRE_B"
                        ? "Total Transferencia Bre-B"
                        : "Total recaudo efectivo"}
                </Typography>
                <Typography sx={{ fontSize: 26, fontWeight: 800, color: "#111827" }}>
                  $ {formatearMiles(totalFiltrado)}
                </Typography>
              </Box>

              {tipoPagoSeleccionado === "TODOS" ? (
                <Box sx={{ display: "flex", gap: { xs: 2, sm: 3 }, flexWrap: "wrap" }}>
                  <Box>
                    <Typography sx={{ fontSize: 12, color: "#6b7280" }}>
                      Total a Recaudar
                    </Typography>
                    <Typography sx={{ fontSize: 15, fontWeight: 700, color: "#374151" }}>
                      $ {formatearMiles(totalMesARecaudar)}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography sx={{ fontSize: 12, color: "#6b7280" }}>
                      Mercancía Devuelta
                    </Typography>
                    <Typography sx={{ fontSize: 15, fontWeight: 700, color: "#dc2626" }}>
                      $ {formatearMiles(totalMesMercanciaDevuelta)}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography sx={{ fontSize: 12, color: "#6b7280" }}>
                      Cupo Crédito Banco
                    </Typography>
                    <Typography sx={{ fontSize: 15, fontWeight: 700, color: "#7c3aed" }}>
                      $ {formatearMiles(totalMesCupoCredito)}
                    </Typography>
                  </Box>
                  <Box>
                    <Typography sx={{ fontSize: 12, color: "#6b7280" }}>
                      Transferencia Bre-B
                    </Typography>
                    <Typography sx={{ fontSize: 15, fontWeight: 700, color: "#0284c7" }}>
                      $ {formatearMiles(totalMesTransferenciaBreB)}
                    </Typography>
                  </Box>
                  {/* <Box>
                    <Typography sx={{ fontSize: 12, color: "#6b7280" }}>
                      Corresponsal
                    </Typography>
                    <Typography sx={{ fontSize: 15, fontWeight: 700, color: "#0f766e" }}>
                      $ {formatearMiles(totalMesCorresponsal)}
                    </Typography>
                  </Box> */}
                  <Box>
                    <Typography sx={{ fontSize: 12, color: "#6b7280" }}>
                      Efectivo
                    </Typography>
                    <Typography sx={{ fontSize: 15, fontWeight: 700, color: "#15803d" }}>
                      $ {formatearMiles(totalMesEfectivo)}
                    </Typography>
                  </Box>
                </Box>
              ) : (
                <Typography sx={{ fontSize: 13, color: "#6b7280", fontWeight: 600 }}>
                  {tipoPagoSeleccionado === "CUPO_CREDITO"
                    ? "Cupo Crédito Banco"
                    : tipoPagoSeleccionado === "BRE_B"
                      ? "Transferencia Bre-B"
                      : "Pagos en efectivo"}
                </Typography>
              )}

              {esSurtialimentos && (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                  {consignacionGeneral && (
                    <Typography sx={{ fontSize: 12, fontWeight: 600, color: "#15803d" }}>
                      Consignado a: {consignacionGeneral === "ALPINA" ? "Alpina" : "Mi cuenta"}
                    </Typography>
                  )}
                  <Button
                    variant="contained"
                    size="small"
                    onClick={() =>
                      setSolicitudConsignacion({
                        tipo: "GENERAL",
                        titulo: "Consignar total del mes",
                        subtitulo: `Mes ${mesAnoSeleccionado} · Total de todas las filas`,
                        monto: totalFiltrado,
                      })
                    }
                    sx={{
                      textTransform: "none",
                      fontWeight: 700,
                      bgcolor: "#3338a0",
                      "&:hover": { bgcolor: "#272b7d" },
                    }}
                  >
                    Consignar total mes
                  </Button>
                </Box>
              )}
            </Paper>

            <TableContainer
              component={Paper}
              elevation={0}
              sx={{ width: "100%", borderRadius: 2, overflowX: "auto", border: "1px solid #f1f5f9" }}
            >
              <Table sx={{ minWidth: 1200 }}>
                <TableHead>
                  <TableRow>
                    <TableCell
                      sx={{
                        backgroundColor: "#f8fafc",
                        color: "#3338a0",
                        fontSize: 13,
                        fontWeight: 800,
                        py: 1.5,
                        whiteSpace: "nowrap",
                        borderBottom: "2px solid #e2e8f0",
                        verticalAlign: "bottom",
                        lineHeight: 1.25,
                      }}
                    >
                      Usuario
                    </TableCell>

                    <TableCell
                      sx={{
                        backgroundColor: "#f8fafc",
                        color: "#374151",
                        fontSize: 13,
                        fontWeight: 700,
                        py: 1.5,
                        whiteSpace: "nowrap",
                        borderBottom: "2px solid #e2e8f0",
                        verticalAlign: "bottom",
                        lineHeight: 1.25,
                      }}
                    >
                      Fecha
                    </TableCell>

                    <TableCell
                      sx={{
                        backgroundColor: "#f8fafc",
                        color: "#374151",
                        fontSize: 13,
                        fontWeight: 700,
                        py: 1.5,
                        whiteSpace: "nowrap",
                        borderBottom: "2px solid #e2e8f0",
                        verticalAlign: "bottom",
                        lineHeight: 1.25,
                      }}
                    >
                      Total a Recaudar
                    </TableCell>

                    <TableCell
                      sx={{
                        backgroundColor: "#f8fafc",
                        color: "#dc2626",
                        fontSize: 13,
                        fontWeight: 700,
                        py: 1.5,
                        whiteSpace: "nowrap",
                        borderBottom: "2px solid #e2e8f0",
                        verticalAlign: "bottom",
                        lineHeight: 1.25,
                      }}
                    >
                      <Box sx={{ display: "inline-block", textAlign: "left" }}>
                        <Box component="span" sx={{ display: "block" }}>
                          Total Mercancía
                        </Box>
                        <Box component="span" sx={{ display: "block" }}>
                          Devuelta
                        </Box>
                      </Box>
                    </TableCell>

                    <TableCell
                      sx={{
                        backgroundColor: "#f8fafc",
                        color: "#111827",
                        fontSize: 13,
                        fontWeight: 700,
                        py: 1.5,
                        whiteSpace: "nowrap",
                        borderBottom: "2px solid #e2e8f0",
                        verticalAlign: "bottom",
                        lineHeight: 1.25,
                      }}
                    >
                      Total Recaudado
                    </TableCell>

                    {(tipoPagoSeleccionado === "TODOS" ||
                      tipoPagoSeleccionado === "CUPO_CREDITO") && (
                      <TableCell
                        sx={{
                          backgroundColor: "#f8fafc",
                          color: "#7c3aed",
                          fontSize: 13,
                          fontWeight: 700,
                          py: 1.5,
                          whiteSpace: "nowrap",
                          borderBottom: "2px solid #e2e8f0",
                          verticalAlign: "bottom",
                          lineHeight: 1.25,
                        }}
                      >
                        Cupo Crédito Banco
                      </TableCell>
                    )}

                    {(tipoPagoSeleccionado === "TODOS" ||
                      tipoPagoSeleccionado === "BRE_B") && (
                      <TableCell
                        sx={{
                          backgroundColor: "#f8fafc",
                          color: "#0284c7",
                          fontSize: 13,
                          fontWeight: 700,
                          py: 1.5,
                          whiteSpace: "nowrap",
                          borderBottom: "2px solid #e2e8f0",
                          verticalAlign: "bottom",
                          lineHeight: 1.25,
                        }}
                      >
                        Transferencia Bre-B
                      </TableCell>
                    )}

                    {/* {(tipoPagoSeleccionado === "TODOS" ||
                      tipoPagoSeleccionado === "CORRESPONSAL") && (
                      <TableCell
                        sx={{
                          backgroundColor: "#f8fafc",
                          color: "#0f766e",
                          fontSize: 13,
                          fontWeight: 700,
                          py: 1.5,
                          whiteSpace: "nowrap",
                          borderBottom: "2px solid #e2e8f0",
                          verticalAlign: "bottom",
                          lineHeight: 1.25,
                        }}
                      >
                        <Box sx={{ display: "inline-block", textAlign: "left" }}>
                          <Box component="span" sx={{ display: "block" }}>
                            Consignaciones
                          </Box>
                          <Box component="span" sx={{ display: "block" }}>
                            Corresponsal Bancarios
                          </Box>
                        </Box>
                      </TableCell>
                    )} */}

                    {(tipoPagoSeleccionado === "TODOS" ||
                      tipoPagoSeleccionado === "EFECTIVO") && (
                      <TableCell
                        sx={{
                          backgroundColor: "#f8fafc",
                          color: "#15803d",
                          fontSize: 13,
                          fontWeight: 700,
                          py: 1.5,
                          whiteSpace: "nowrap",
                          borderBottom: "2px solid #e2e8f0",
                          verticalAlign: "bottom",
                          lineHeight: 1.25,
                        }}
                      >
                        Total Recaudo Efectivo
                      </TableCell>
                    )}

                    <TableCell
                      sx={{
                        backgroundColor: "#f8fafc",
                        color: "#374151",
                        fontSize: 13,
                        fontWeight: 700,
                        py: 1.5,
                        whiteSpace: "nowrap",
                        borderBottom: "2px solid #e2e8f0",
                        verticalAlign: "bottom",
                        lineHeight: 1.25,
                      }}
                    >
                      Acciones
                    </TableCell>
                  </TableRow>
                </TableHead>

                <TableBody>
                  {filas.map((fila) => (
                    <TableRow key={fila.fecha} hover>
                      <TableCell
                        sx={{
                          fontSize: 13.5,
                          fontWeight: 600,
                          color: "#3338a0",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {fila.usuario || "carlos.recaudo"}
                      </TableCell>

                      <TableCell sx={{ py: 1.5, whiteSpace: "nowrap" }}>
                        <TextField
                          type="date"
                          value={formatearFecha(fila.fecha)}
                          disabled
                          size="small"
                          sx={{ width: 170 }}
                        />
                      </TableCell>

                      <TableCell
                        sx={{
                          fontSize: 13.5,
                          fontWeight: 600,
                          color: "#374151",
                          whiteSpace: "nowrap",
                        }}
                      >
                        $ {formatearMiles(fila.totalARecaudar)}
                      </TableCell>

                      <TableCell
                        sx={{
                          fontSize: 13.5,
                          fontWeight: 600,
                          color: "#dc2626",
                          whiteSpace: "nowrap",
                        }}
                      >
                        $ {formatearMiles(fila.totalMercanciaDevuelta)}
                      </TableCell>

                      <TableCell
                        sx={{
                          fontSize: 13.5,
                          fontWeight: 700,
                          color: "#111827",
                          whiteSpace: "nowrap",
                        }}
                      >
                        $ {formatearMiles(fila.recaudo)}
                      </TableCell>

                      {(tipoPagoSeleccionado === "TODOS" ||
                        tipoPagoSeleccionado === "CUPO_CREDITO") && (
                        <TableCell
                          sx={{
                            fontSize: 13.5,
                            fontWeight: 600,
                            color: "#7c3aed",
                            whiteSpace: "nowrap",
                          }}
                        >
                          $ {formatearMiles(fila.totalCupoCredito)}
                        </TableCell>
                      )}

                      {(tipoPagoSeleccionado === "TODOS" ||
                        tipoPagoSeleccionado === "BRE_B") && (
                        <TableCell
                          sx={{
                            fontSize: 13.5,
                            fontWeight: 600,
                            color: "#0284c7",
                            whiteSpace: "nowrap",
                          }}
                        >
                          $ {formatearMiles(fila.totalTransferenciaBreB)}
                        </TableCell>
                      )}

                      {/* {(tipoPagoSeleccionado === "TODOS" ||
                        tipoPagoSeleccionado === "CORRESPONSAL") && (
                        <TableCell
                          sx={{
                            fontSize: 13.5,
                            fontWeight: 600,
                            color: "#0f766e",
                            whiteSpace: "nowrap",
                          }}
                        >
                          $ {formatearMiles(fila.consignacionesCorresponsal)}
                        </TableCell>
                      )} */}

                      {(tipoPagoSeleccionado === "TODOS" ||
                        tipoPagoSeleccionado === "EFECTIVO") && (
                        <TableCell
                          sx={{
                            fontSize: 13.5,
                            fontWeight: 600,
                            color: "#15803d",
                            whiteSpace: "nowrap",
                          }}
                        >
                          $ {formatearMiles(fila.totalEfectivo)}
                        </TableCell>
                      )}

                      <TableCell sx={{ whiteSpace: "nowrap" }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
                          <Button
                            variant="text"
                            onClick={() => verDetalle(fila)}
                            sx={{
                              minWidth: "auto",
                              p: 0,
                              color: "#00a8e8",
                              fontSize: 13.5,
                              textTransform: "none",
                            }}
                          >
                            Ver detalle ({fila.registros.length})
                          </Button>

                          {esSurtialimentos && (
                            <Button
                              variant="outlined"
                              size="small"
                              onClick={() =>
                                setSolicitudConsignacion({
                                  tipo: "FILA",
                                  titulo: "Consignar recaudo del día",
                                  subtitulo: `Fecha ${fila.fecha} · ${fila.registros.length} factura(s)`,
                                  monto: fila.recaudo,
                                  fechaKey: fila.fecha,
                                })
                              }
                              sx={{
                                textTransform: "none",
                                fontSize: 12.5,
                                fontWeight: 600,
                                borderColor: consignacionesPorFecha[fila.fecha] ? "#15803d" : "#3338a0",
                                color: consignacionesPorFecha[fila.fecha] ? "#15803d" : "#3338a0",
                              }}
                            >
                              {consignacionesPorFecha[fila.fecha]
                                ? `Consignado (${consignacionesPorFecha[fila.fecha] === "ALPINA" ? "Alpina" : "Mi cuenta"})`
                                : "Consignar"}
                            </Button>
                          )}
                        </Box>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </>
        )}
      </Box>

      <Dialog
        open={Boolean(solicitudConsignacion)}
        onClose={() => setSolicitudConsignacion(null)}
        fullWidth
        maxWidth="xs"
        slotProps={{
          paper: {
            sx: { borderRadius: 3, m: 2 },
          },
        }}
      >
        <DialogTitle
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            pr: 1,
          }}
        >
          <Box>
            <Typography sx={{ fontSize: 19, fontWeight: 800, color: "#111827" }}>
              {solicitudConsignacion?.titulo}
            </Typography>
            <Typography sx={{ fontSize: 13, color: "#6b7280", mt: 0.25 }}>
              {solicitudConsignacion?.subtitulo}
            </Typography>
          </Box>
          <IconButton onClick={() => setSolicitudConsignacion(null)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>

        <Divider />

        <DialogContent sx={{ pt: 2.5 }}>
          <Paper
            elevation={0}
            sx={{
              backgroundColor: "#f8fafc",
              borderRadius: 2,
              p: 2,
              mb: 2.5,
              textAlign: "center",
            }}
          >
            <Typography sx={{ fontSize: 12.5, color: "#6b7280", mb: 0.5 }}>
              Valor a consignar
            </Typography>
            <Typography sx={{ fontSize: 28, fontWeight: 800, color: "#111827" }}>
              $ {formatearMiles(solicitudConsignacion?.monto || 0)}
            </Typography>
          </Paper>

          <Typography sx={{ fontSize: 13.5, fontWeight: 700, color: "#374151", mb: 1.5 }}>
            Seleccione a dónde desea consignar:
          </Typography>

          <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
            <Button
              variant="contained"
              fullWidth
              onClick={() => confirmarConsignacion("ALPINA")}
              sx={{
                py: 1.25,
                textTransform: "none",
                fontWeight: 700,
                bgcolor: "#3338a0",
                "&:hover": { bgcolor: "#272b7d" },
              }}
            >
              Consignar a Alpina
            </Button>

            <Button
              variant="outlined"
              fullWidth
              onClick={() => confirmarConsignacion("MI_CUENTA")}
              sx={{
                py: 1.25,
                textTransform: "none",
                fontWeight: 700,
                borderColor: "#3338a0",
                color: "#3338a0",
              }}
            >
              Consignar a mi cuenta
            </Button>
          </Box>
        </DialogContent>

        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setSolicitudConsignacion(null)}
            sx={{ textTransform: "none", color: "#6b7280" }}
          >
            Cancelar
          </Button>
        </DialogActions>
      </Dialog>

      <Snackbar
        open={Boolean(mensajeConfirmacion)}
        autoHideDuration={4000}
        onClose={() => setMensajeConfirmacion("")}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={() => setMensajeConfirmacion("")}
          severity="success"
          variant="filled"
          sx={{ width: "100%" }}
        >
          {mensajeConfirmacion}
        </Alert>
      </Snackbar>
    </Box>
  );
}

export default ConciliacionMensual;