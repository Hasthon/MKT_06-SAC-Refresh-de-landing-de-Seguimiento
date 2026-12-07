import React, { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

const Seguimiento = ({ isInsideDashboard = false, initialOf = '' }) => {
  const location = useLocation();
  const navigate = useNavigate();
  
  // Parse query params to extract order number (OF)
  const getQueryParamOf = () => {
    if (isInsideDashboard) return initialOf;
    const params = new URLSearchParams(location.search);
    return params.get('of') || '';
  };

  const initialOfValue = getQueryParamOf();
  const [trackingInput, setTrackingInput] = useState(initialOfValue);
  const [activeOf, setActiveOf] = useState(initialOfValue);
  const [showTooltip, setShowTooltip] = useState(false);
  const [isTimelineExpanded, setIsTimelineExpanded] = useState(false);
  const [showEvidenceModal, setShowEvidenceModal] = useState(false);
  const [showIncidentEvidenceModal, setShowIncidentEvidenceModal] = useState(false);
  const [showStatusInfoModal, setShowStatusInfoModal] = useState(false);
  const [copiedOf, setCopiedOf] = useState(false);
  const [isOfEvaluationExpanded, setIsOfEvaluationExpanded] = useState(false);
  const [showEmisorLastName, setShowEmisorLastName] = useState(false);
  const [showDestinatarioLastName, setShowDestinatarioLastName] = useState(false);
  const [showDownloadNotification, setShowDownloadNotification] = useState(false);
  const [paymentsPaid, setPaymentsPaid] = useState({});
  const [isRedirectingToPayment, setIsRedirectingToPayment] = useState(false);
  const statusCardRef = useRef(null);

  const scrollToStatusOnMobile = () => {
    if (window.innerWidth < 768) {
      setTimeout(() => {
        if (statusCardRef.current) {
          const navbar = document.querySelector('.navbar-container');
          const navbarHeight = navbar ? navbar.offsetHeight : 0;
          const elementTop = statusCardRef.current.getBoundingClientRect().top + window.scrollY;
          window.scrollTo({
            top: Math.max(0, elementTop - navbarHeight - 16),
            behavior: 'smooth'
          });
        }
      }, 100);
    }
  };

  const handleCopyOf = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedOf(true);
    setTimeout(() => setCopiedOf(false), 2000);
  };

  const handlePayment = (ofNumber) => {
    setIsRedirectingToPayment(true);
    setTimeout(() => {
      setIsRedirectingToPayment(false);
      setPaymentsPaid(prev => ({ ...prev, [ofNumber]: true }));
    }, 2000);
  };

  useEffect(() => {
    if (isInsideDashboard) {
      setTrackingInput(initialOf);
      setActiveOf(initialOf);
    }
  }, [initialOf, isInsideDashboard]);

  // Synchronize state when query parameter changes
  useEffect(() => {
    const ofParam = getQueryParamOf();
    setTrackingInput(ofParam);
    setActiveOf(ofParam);
  }, [location.search]);

  // Keep timeline accordion collapsed by default and scroll to status on mobile
  useEffect(() => {
    setIsTimelineExpanded(false);
    if (activeOf) {
      scrollToStatusOnMobile();
    }
  }, [activeOf]);



  // Determine user segment styles
  const isLoggedIn = localStorage.getItem('isLoggedIn') === 'true';
  const userRole = localStorage.getItem('userRole') || 'Persona Natural';
  
  let themeClass = '';
  if (isLoggedIn) {
    if (userRole === 'Somos Partner') themeClass = 'theme-partner';
    else if (userRole === 'Empresas') themeClass = 'theme-empresas';
  }

  // Open Boleta download notification if redirected from login page with openBoleta flag
  useEffect(() => {
    if (location.state?.openBoleta && isLoggedIn) {
      triggerDownloadNotification();
      // Clean location state to avoid reopen on reload
      window.history.replaceState({}, document.title);
    }
  }, [location.state, isLoggedIn]);

  useEffect(() => {
    if (showDownloadNotification) {
      const timer = setTimeout(() => {
        setShowDownloadNotification(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [showDownloadNotification]);

  const triggerDownloadNotification = () => {
    setShowDownloadNotification(true);
    // Simulate real file download by targeting public file
    const link = document.createElement('a');
    link.href = '/comprobante-of.pdf';
    link.download = `boleta-${activeOf || 'envio'}.pdf`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const renderNameWithToggle = (firstName, lastName, showState, setShowState) => {
    if (isLoggedIn) {
      return (
        <span className="font-semibold text-[#303030]">
          {firstName} {lastName}
        </span>
      );
    } else {
      const masked = lastName[0] + '•'.repeat(lastName.length - 1);
      return (
        <span className="font-semibold text-[#303030]">
          {firstName} {masked}
        </span>
      );
    }
  };

  const renderDeliveryAddress = (address) => {
    if (!address) return '';
    if (isLoggedIn) {
      return (
        <span className="text-[#303030] font-semibold text-left">
          {address}
        </span>
      );
    } else {
      let streetName = address;

      if (address.includes(' - ')) {
        const parts = address.split(' - ');
        
        // Caso 1: Dirección - Comuna/Región (ej: "Pasaje Las Rosas 425 Pobl Corvi . - Puerto Varas")
        if (/\d/.test(parts[0])) {
          const streetMatch = parts[0].match(/^(.*?)(?:\s+\d.*)$/);
          streetName = streetMatch ? streetMatch[1].trim() : parts[0];
        } 
        // Caso 2: Sucursal - Dirección (ej: "Sucursal Starken Providencia Centro - Av. Manuel Montt 124")
        else if (parts.length >= 2 && /\d/.test(parts[1])) {
          const streetMatch = parts[1].match(/^(.*?)(?:\s+\d.*)$/);
          streetName = streetMatch ? streetMatch[1].trim() : parts[1];
        } else {
          streetName = parts[0];
        }
      } else {
        const streetMatch = address.match(/^(.*?)(?:\s+\d.*)$/);
        if (streetMatch) {
          streetName = streetMatch[1].trim();
        }
      }

      return (
        <span className="text-[#303030] font-semibold text-left">
          {streetName} ••••
        </span>
      );
    }
  };

  const handleSearch = (e) => {
    if (e) e.preventDefault();
    if (trackingInput.trim()) {
      if (window.innerWidth < 768 && document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
      setActiveOf(trackingInput.trim());
      if (!isInsideDashboard) {
        navigate(`/seguimiento?of=${trackingInput.trim()}`);
      }
      scrollToStatusOnMobile();
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  // Helper to format dates dynamically (eg: "Miércoles, 19 de Agosto de 2026")
  const getFormattedDate = (daysAgo = 0) => {
    const date = new Date();
    date.setDate(date.getDate() - daysAgo);
    const weekdays = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    const months = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
    return `${weekdays[date.getDay()]}, ${date.getDate()} de ${months[date.getMonth()]} de ${date.getFullYear()}`;
  };

  // Mock tracking database lookup
  const getTrackingData = (ofNumber) => {
    if (!ofNumber) return null;
    
    const prefix = ofNumber.substring(0, 3);
    const isPaid = paymentsPaid[ofNumber] || false;

    // Prefixes: 111, 222, 333, 444, 555
    if (prefix === '111') {
      return {
        ofNumber: ofNumber,
        status: 'creado',
        statusMessage: 'Solicitud de envío creada',
        destination: 'PUERTO VARAS',
        deliveryInfo: 'Solicitud de envío ingresada digitalmente por remitente.',
        deliveryAddress: 'Pasaje Las Rosas 425 Pobl Corvi . - Puerto Varas',
        origin: 'Santiago',
        destinationCommune: 'Puerto Varas',
        paymentType: 'Online',
        paymentStatus: isPaid ? 'Pagado' : 'Por pagar',
        emisor: { firstName: 'Iván', lastName: 'González' },
        destinatario: { firstName: 'María', lastName: 'Gómez' },
        activeStep: 0,
        timeline: [
          {
            date: getFormattedDate(0),
            events: [
              { time: '08:30', description: 'Solicitud de envío creada' }
            ]
          }
        ],
        evidence: null
      };
    }

    if (prefix === '222') {
      return {
        ofNumber: ofNumber,
        status: 'en_reparto',
        statusMessage: 'El envío se encuentra en reparto',
        destination: 'PUERTO VARAS',
        deliveryInfo: 'En ruta de entrega a domicilio.',
        deliveryAddress: 'Pasaje Las Rosas 425 Pobl Corvi . - Puerto Varas',
        origin: 'Santiago',
        destinationCommune: 'Puerto Varas',
        paymentType: 'Online',
        paymentStatus: isPaid ? 'Pagado' : 'Por pagar',
        emisor: { firstName: 'Iván', lastName: 'González' },
        destinatario: { firstName: 'María', lastName: 'Gómez' },
        activeStep: 4,
        timeline: [
          {
            date: getFormattedDate(0),
            events: [
              { time: '08:54', description: 'En reparto a domicilio' }
            ]
          },
          {
            date: getFormattedDate(1),
            events: [
              { time: '12:48', description: 'Recibido en sucursal de destino Puerto Varas' }
            ]
          },
          {
            date: getFormattedDate(2),
            events: [
              { time: '16:32', description: 'Recibido por Starken en Centro de Distribución' },
              { time: '12:29', description: 'Solicitud de envío creada' }
            ]
          }
        ],
        evidence: null
      };
    }

    if (prefix === '333') {
      return {
        ofNumber: ofNumber,
        status: 'entregado',
        statusMessage: 'El envío ya fue entregado',
        destination: 'PUERTO VARAS',
        deliveryInfo: `Entregado con fecha ${getFormattedDate(0)} 13:10:48.`,
        deliveryAddress: 'Pasaje Las Rosas 425 Pobl Corvi . - Puerto Varas',
        origin: 'Santiago',
        destinationCommune: 'Puerto Varas',
        paymentType: 'Cta cte',
        paymentStatus: 'Pagado',
        emisor: { firstName: 'Iván', lastName: 'González' },
        destinatario: { firstName: 'María', lastName: 'Gómez' },
        activeStep: 5,
        timeline: [
          {
            date: getFormattedDate(0),
            events: [
              { time: '13:10', description: 'Entregado a destinatario' },
              { time: '08:54', description: 'En reparto a domicilio' }
            ]
          },
          {
            date: getFormattedDate(1),
            events: [
              { time: '12:48', description: 'Recibido en sucursal de destino Puerto Varas' }
            ]
          },
          {
            date: getFormattedDate(2),
            events: [
              { time: '16:32', description: 'Recibido por Starken en Centro de Distribución' },
              { time: '12:29', description: 'Solicitud de envío creada' }
            ]
          }
        ],
        evidence: {
          recipientName: 'MARIA GOMEZ SOTO',
          rut: '15.672.481-K',
          signatureUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="150" height="60" viewBox="0 0 150 60"><path d="M 10 30 Q 30 10 50 40 T 90 20 T 130 50" fill="none" stroke="%23411C72" stroke-width="3" stroke-linecap="round"/></svg>',
          date: `${getFormattedDate(0)} 13:10:48`,
          photoUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?q=80&w=300&auto=format&fit=crop'
        }
      };
    }

    if (prefix === '444') {
      return {
        ofNumber: ofNumber,
        status: 'creado',
        statusMessage: 'Solicitud de envío creada',
        destination: 'PROVIDENCIA',
        deliveryInfo: 'Solicitud de envío creada. Despacho a Sucursal Starken.',
        deliveryAddress: 'Sucursal Starken Providencia Centro - Av. Manuel Montt 124',
        origin: 'Santiago',
        destinationCommune: 'Providencia',
        paymentType: 'Online',
        paymentStatus: isPaid ? 'Pagado' : 'Por pagar',
        emisor: { firstName: 'Iván', lastName: 'González' },
        destinatario: { firstName: 'María', lastName: 'Gómez' },
        activeStep: 0,
        isSucursalDelivery: true,
        timeline: [
          {
            date: getFormattedDate(0),
            events: [
              { time: '08:30', description: 'Solicitud de envío creada' }
            ]
          }
        ],
        evidence: null
      };
    }

    if (prefix === '555') {
      return {
        ofNumber: ofNumber,
        status: 'en_sucursal',
        statusMessage: '¡Listo para retirar!',
        destination: 'PROVIDENCIA',
        deliveryInfo: 'Disponible para retiro en sucursal Providencia Centro.',
        deliveryAddress: 'Sucursal Starken Providencia Centro - Av. Manuel Montt 124',
        origin: 'Santiago',
        destinationCommune: 'Providencia',
        paymentType: 'Online',
        paymentStatus: isPaid ? 'Pagado' : 'Por pagar',
        emisor: { firstName: 'Iván', lastName: 'González' },
        destinatario: { firstName: 'María', lastName: 'Gómez' },
        activeStep: 3,
        isSucursalDelivery: true,
        timeline: [
          {
            date: getFormattedDate(0),
            events: [
              { time: '11:15', description: 'Recibido en sucursal de destino Providencia Centro' }
            ]
          },
          {
            date: getFormattedDate(1),
            events: [
              { time: '14:20', description: 'En tránsito hacia sucursal de destino' }
            ]
          },
          {
            date: getFormattedDate(2),
            events: [
              { time: '09:00', description: 'Recibido por Starken' },
              { time: '08:30', description: 'Solicitud de envío creada' }
            ]
          }
        ],
        evidence: null
      };
    }

    // Prefixes 6662, 6663, 6664 (Incidencias específicas en reparto)
    const prefix4 = ofNumber.substring(0, 4);

    // Incidencia 6662: No se ubica al destinatario (Paso 4: En reparto, con botón de evidencia)
    if (prefix4 === '6662') {
      return {
        ofNumber: ofNumber,
        status: 'incidencia',
        hasIncident: true,
        incidentType: 'no_ubica_destinatario',
        incidentStepIndex: 4, // 'En reparto'
        statusMessage: 'Envío con incidencia en reparto',
        destination: 'PUERTO VARAS',
        deliveryInfo: 'No fue posible ubicar al destinatario en el domicilio durante la visita de reparto.',
        deliveryAddress: 'Pasaje Las Rosas 425 Pobl Corvi . - Puerto Varas',
        origin: 'Santiago',
        destinationCommune: 'Puerto Varas',
        paymentType: 'Online',
        paymentStatus: isPaid ? 'Pagado' : 'Por pagar',
        emisor: { firstName: 'Iván', lastName: 'González' },
        destinatario: { firstName: 'María', lastName: 'Gómez' },
        activeStep: 4, // En reparto
        timeline: [
          {
            date: getFormattedDate(0),
            events: [
              { time: '11:45', description: 'Incidencia en reparto: No se ubica al destinatario en el domicilio.', isIncident: true, hasEvidence: true },
              { time: '08:54', description: 'En reparto a domicilio' }
            ]
          },
          {
            date: getFormattedDate(1),
            events: [
              { time: '12:48', description: 'Recibido en sucursal de destino Puerto Varas' }
            ]
          },
          {
            date: getFormattedDate(2),
            events: [
              { time: '16:32', description: 'Recibido por Starken en Centro de Distribución' },
              { time: '12:29', description: 'Solicitud de envío creada' }
            ]
          }
        ],
        evidence: null,
        incidentEvidence: {
          type: 'No se ubica al destinatario',
          time: '11:45',
          date: getFormattedDate(0),
          driverSelection: 'No se ubica al destinatario en el domicilio',
          photoUrl: '/evidencia-incidencia-6662.jpg'
        }
      };
    }

    // Incidencia 6663: Rechazado por cliente (Paso 4: En reparto)
    if (prefix4 === '6663') {
      return {
        ofNumber: ofNumber,
        status: 'incidencia',
        hasIncident: true,
        incidentType: 'rechazado_cliente',
        incidentStepIndex: 4, // 'En reparto'
        statusMessage: 'Envío con incidencia en reparto',
        destination: 'PUERTO VARAS',
        deliveryInfo: 'El envío fue rechazado por el cliente/destinatario al momento de la entrega.',
        deliveryAddress: 'Pasaje Las Rosas 425 Pobl Corvi . - Puerto Varas',
        origin: 'Santiago',
        destinationCommune: 'Puerto Varas',
        paymentType: 'Online',
        paymentStatus: isPaid ? 'Pagado' : 'Por pagar',
        emisor: { firstName: 'Iván', lastName: 'González' },
        destinatario: { firstName: 'María', lastName: 'Gómez' },
        activeStep: 4, // En reparto
        timeline: [
          {
            date: getFormattedDate(0),
            events: [
              { time: '14:20', description: 'Incidencia en reparto: Rechazado por cliente en domicilio.', isIncident: true, hasEvidence: false },
              { time: '09:10', description: 'En reparto a domicilio' }
            ]
          },
          {
            date: getFormattedDate(1),
            events: [
              { time: '12:48', description: 'Recibido en sucursal de destino Puerto Varas' }
            ]
          },
          {
            date: getFormattedDate(2),
            events: [
              { time: '16:32', description: 'Recibido por Starken en Centro de Distribución' },
              { time: '12:29', description: 'Solicitud de envío creada' }
            ]
          }
        ],
        evidence: null,
        incidentEvidence: null
      };
    }

    // Incidencia 6664: Sin moradores (Paso 4: En reparto, con botón de evidencia)
    if (prefix4 === '6664') {
      return {
        ofNumber: ofNumber,
        status: 'incidencia',
        hasIncident: true,
        incidentType: 'sin_moradores',
        incidentStepIndex: 4, // 'En reparto'
        statusMessage: 'Envío con incidencia en reparto',
        destination: 'PUERTO VARAS',
        deliveryInfo: 'El repartidor acudió al domicilio pero se encontraba sin moradores.',
        deliveryAddress: 'Pasaje Las Rosas 425 Pobl Corvi . - Puerto Varas',
        origin: 'Santiago',
        destinationCommune: 'Puerto Varas',
        paymentType: 'Online',
        paymentStatus: isPaid ? 'Pagado' : 'Por pagar',
        emisor: { firstName: 'Iván', lastName: 'González' },
        destinatario: { firstName: 'María', lastName: 'Gómez' },
        activeStep: 4, // En reparto
        timeline: [
          {
            date: getFormattedDate(0),
            events: [
              { time: '11:30', description: 'Incidencia en reparto: Sin moradores en el domicilio de entrega.', isIncident: true, hasEvidence: true },
              { time: '08:45', description: 'En reparto a domicilio' }
            ]
          },
          {
            date: getFormattedDate(1),
            events: [
              { time: '12:48', description: 'Recibido en sucursal de destino Puerto Varas' }
            ]
          },
          {
            date: getFormattedDate(2),
            events: [
              { time: '16:32', description: 'Recibido por Starken en Centro de Distribución' },
              { time: '12:29', description: 'Solicitud de envío creada' }
            ]
          }
        ],
        evidence: null,
        incidentEvidence: {
          type: 'Sin moradores',
          time: '11:30',
          date: getFormattedDate(0),
          driverSelection: 'Sin moradores en el domicilio de entrega',
          photoUrl: '/evidencia-incidencia-6664.jpg'
        }
      };
    }


    // Prefixes 7771, 7772 (Seguimiento de envío internacional - 8 pasos)
    if (prefix4 === '7771') {
      return {
        ofNumber: ofNumber,
        status: 'en_transito_internacional',
        isInternational: true,
        statusMessage: 'El envío se encuentra en tránsito internacional',
        destination: 'SANTIAGO',
        deliveryInfo: 'En traslado internacional hacia Chile.',
        deliveryAddress: 'Av. Providencia 1240 Dpto 502 - Santiago',
        origin: 'Miami, EE.UU.',
        destinationCommune: 'Santiago',
        paymentType: 'Online',
        paymentStatus: 'Pagado',
        emisor: { firstName: 'Iván', lastName: 'González' },
        destinatario: { firstName: 'María', lastName: 'Gómez' },
        activeStep: 0, // Paso 1: Tránsito internacional
        timeline: [
          {
            date: getFormattedDate(0),
            events: [
              { time: '10:15', description: 'Envío en tránsito internacional hacia Chile' }
            ]
          }
        ],
        evidence: null
      };
    }

    if (prefix4 === '7772') {
      return {
        ofNumber: ofNumber,
        status: 'en_reparto',
        isInternational: true,
        statusMessage: 'El envío se encuentra en reparto',
        destination: 'SANTIAGO',
        deliveryInfo: 'En ruta de entrega a domicilio.',
        deliveryAddress: 'Av. Providencia 1240 Dpto 502 - Santiago',
        origin: 'Miami, EE.UU.',
        destinationCommune: 'Santiago',
        paymentType: 'Online',
        paymentStatus: 'Pagado',
        emisor: { firstName: 'Iván', lastName: 'González' },
        destinatario: { firstName: 'María', lastName: 'Gómez' },
        activeStep: 6, // Paso 7: En reparto
        timeline: [
          {
            date: getFormattedDate(0),
            events: [
              { time: '08:54', description: 'En reparto a domicilio' }
            ]
          },
          {
            date: getFormattedDate(1),
            events: [
              { time: '16:20', description: 'Recibido en sucursal de destino Santiago' },
              { time: '10:05', description: 'En tránsito hacia sucursal de destino' }
            ]
          },
          {
            date: getFormattedDate(2),
            events: [
              { time: '15:40', description: 'Recibido por Starken en Centro de Distribución' },
              { time: '11:30', description: 'Liberado por aduana' }
            ]
          },
          {
            date: getFormattedDate(3),
            events: [
              { time: '14:10', description: 'Recepción en aduana Chile' }
            ]
          },
          {
            date: getFormattedDate(5),
            events: [
              { time: '09:00', description: 'Envío en tránsito internacional hacia Chile' }
            ]
          }
        ],
        evidence: null
      };
    }


    // Prefix 888 (5 estados de incidencia con mensaje de derivación a atención al cliente)
    if (prefix === '888') {
      return {
        ofNumber: ofNumber,
        status: 'incidencia_contacto',
        isContactIncident: true,
        statusMessage: 'Información importante sobre tu envío',
        timeline: [],
        evidence: null
      };
    }


    // Exact screenshot data for number 222583926
    if (ofNumber === '222583926') {
      return {
        ofNumber: '222583926',
        status: 'entregado',
        statusMessage: 'El envío ya fue entregado',
        destination: 'PUERTO VARAS',
        deliveryInfo: 'Entregado con fecha 12-02-2024 13:10:48.',
        deliveryAddress: 'Pasaje Las Rosas 425 Pobl Corvi . - Puerto Varas',
        origin: 'Santiago',
        destinationCommune: 'Puerto Varas',
        paymentType: 'Cta cte',
        paymentStatus: 'Pagado',
        emisor: { firstName: 'Iván', lastName: 'González' },
        destinatario: { firstName: 'María', lastName: 'Gómez' },
        activeStep: 5, // 0-indexed, meaning step 6 (Entregado) is complete
        timeline: [
          {
            date: 'Lunes, 12 de Febrero de 2024',
            events: [
              { time: '13:10', description: 'Entregado a destinatario' },
              { time: '08:54', description: 'En reparto a domicilio' }
            ]
          },
          {
            date: 'Viernes, 9 de Febrero de 2024',
            events: [
              { time: '12:48', description: 'Recibido en sucursal de destino Puerto Varas' }
            ]
          },
          {
            date: 'Jueves, 8 de Febrero de 2024',
            events: [
              { time: '16:32', description: 'Recibido por Starken en Centro de Distribución' },
              { time: '12:29', description: 'Solicitud de envío creada' }
            ]
          }
        ],
        evidence: {
          recipientName: 'MARIA GOMEZ SOTO',
          rut: '15.672.481-K',
          signatureUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="150" height="60" viewBox="0 0 150 60"><path d="M 10 30 Q 30 10 50 40 T 90 20 T 130 50" fill="none" stroke="%23411C72" stroke-width="3" stroke-linecap="round"/></svg>',
          date: '12-02-2024 13:10:48',
          photoUrl: 'https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?q=80&w=300&auto=format&fit=crop'
        }
      };
    }

    // Default mock data for any other number
    return {
      ofNumber: ofNumber,
      status: 'en_transito',
      statusMessage: 'El envío se encuentra en tránsito',
      destination: 'CONCEPCION',
      deliveryInfo: 'En viaje hacia Sucursal Concepción Centro.',
      deliveryAddress: 'Av. O\'Higgins 842 Dpto 402 - Concepción',
      origin: 'Santiago',
      destinationCommune: 'Concepción',
      paymentType: 'Efectivo/Online',
      paymentStatus: 'Pagado',
      emisor: { firstName: 'Iván', lastName: 'González' },
      destinatario: { firstName: 'María', lastName: 'Gómez' },
      activeStep: 2, // 3rd step: En tránsito
      timeline: [
        {
          date: getFormattedDate(0),
          events: [
            { time: '09:30', description: 'En tránsito hacia el centro de distribución Concepción' }
          ]
        },
        {
          date: getFormattedDate(1),
          events: [
            { time: '10:42', description: 'Recibido por Starken en Sucursal Providencia' },
            { time: '08:30', description: 'Solicitud de envío creada' }
          ]
        }
      ],
      evidence: null
    };
  };

  const trackingData = getTrackingData(activeOf);

  // Stepper steps configuration
  const steps = trackingData?.isInternational ? [
    { label: 'Tránsito internacional', icon: 'international_transit' },
    { label: 'Recepción en aduana', icon: 'customs_received' },
    { label: 'Liberado por aduana', icon: 'customs_released' },
    { label: 'Recibido por Starken', icon: 'received' },
    { label: 'En tránsito', icon: 'transit' },
    { label: 'En sucursal destino', icon: 'shop' },
    { label: 'En reparto', icon: 'delivery' },
    { label: 'Entregado', icon: 'delivered' }
  ] : trackingData?.isSucursalDelivery ? [
    { label: 'Solicitud de envío creado', icon: 'create' },
    { label: 'Recibido por Starken', icon: 'received' },
    { label: 'En tránsito', icon: 'transit' },
    { label: 'En sucursal destino', icon: 'shop', sublabel: 'listo para retirar' },
    { label: 'Entregado', icon: 'delivered' }
  ] : [
    { label: 'Solicitud de envío creado', icon: 'create' },
    { label: 'Recibido por Starken', icon: 'received' },
    { label: 'En tránsito', icon: 'transit' },
    { label: 'En sucursal destino', icon: 'shop' },
    { label: 'En reparto', icon: 'delivery' },
    { label: 'Entregado', icon: 'delivered' }
  ];

  // Helper to render stepper SVG icons
  const renderStepIcon = (iconName) => {
    switch (iconName) {
      case 'international_transit':
        return (
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2z"></path>
          </svg>
        );
      case 'customs_received':
        return (
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 7l7-3 7 3-2 2H7L5 7z"></path>
            <path d="M8 9v1a4 4 0 0 0 8 0V9"></path>
            <path d="M5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1"></path>
          </svg>
        );
      case 'customs_released':
        return (
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
            <polyline points="9 12 11 14 15 10"></polyline>
          </svg>
        );
      case 'create':
        return (
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
            <polyline points="14 2 14 8 20 8"></polyline>
            <line x1="16" y1="13" x2="8" y2="13"></line>
            <line x1="16" y1="17" x2="8" y2="17"></line>
          </svg>
        );
      case 'received':
        return (
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
            <polyline points="22 4 12 14.01 9 11.01"></polyline>
          </svg>
        );
      case 'transit':
        return (
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <rect x="1" y="3" width="15" height="13"></rect>
            <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
            <circle cx="5.5" cy="18.5" r="2.5"></circle>
            <circle cx="18.5" cy="18.5" r="2.5"></circle>
          </svg>
        );
      case 'shop':
        return (
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
            <polyline points="9 22 9 12 15 12 15 22"></polyline>
          </svg>
        );
      case 'delivery':
        return (
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"></path>
            <path d="M14 9h4l3 3.5v4.5a1 1 0 0 1-1 1h-2"></path>
            <circle cx="7" cy="18" r="2"></circle>
            <circle cx="16" cy="18" r="2"></circle>
            <path d="M6 9h4v4H6z"></path>
          </svg>
        );
      case 'delivered':
        return (
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
            <circle cx="12" cy="7" r="4"></circle>
          </svg>
        );
      default:
        return null;
    }
  };

  // Helper to return dynamic modal content based on active step of flete status
  const getStatusModalContent = (activeStep, hasIncident = false, incidentType = '') => {
    if (hasIncident) {
      switch (incidentType) {
        case 'direccion_incorrecta':
          return {
            title: 'Incidencia en Solicitud',
            subheading: 'Dirección de Destino Incorrecta',
            description: 'Hemos detectado una inconsistencia o falta de datos en la dirección de entrega registrada por el remitente. El envío permanecerá en espera de corrección de datos.',
            actionTitle: '¿Qué debo hacer?',
            actionDescription: 'Comunícate con nuestro canal de atención o solicita al remitente la rectificación de los datos del domicilio para reanudar el despacho.',
            icon: (
              <svg viewBox="0 0 24 24" width="44" height="44" stroke="#D97706" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path>
                <circle cx="12" cy="10" r="3"></circle>
                <line x1="12" y1="8" x2="12" y2="12"></line>
                <line x1="12" y1="16" x2="12.01" y2="16"></line>
              </svg>
            )
          };
        case 'no_ubica_destinatario':
          return {
            title: 'Incidencia en Reparto',
            subheading: 'No se Ubica al Destinatario',
            description: 'El repartidor acudió a la dirección especificada pero no fue posible contactar ni ubicar a la persona destinataria para efectuar la entrega.',
            actionTitle: '¿Qué pasará con mi entrega?',
            actionDescription: 'Puedes revisar la fotografía de visita en el botón "Ver evidencia" dentro del detalle del seguimiento. Se coordinará un nuevo intento.',
            icon: (
              <svg viewBox="0 0 24 24" width="44" height="44" stroke="#D97706" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="8.5" cy="7" r="4"></circle>
                <line x1="18" y1="8" x2="23" y2="13"></line>
                <line x1="23" y1="8" x2="18" y2="13"></line>
              </svg>
            )
          };
        case 'rechazado_cliente':
          return {
            title: 'Incidencia en Reparto',
            subheading: 'Rechazado por Cliente',
            description: 'Al momento de realizar la entrega en el domicilio de destino, el cliente o receptor rechazó la recepción de la encomienda.',
            actionTitle: '¿Qué ocurre ahora?',
            actionDescription: 'El envío será retornado al centro de distribución o a la sucursal de origen. Si consideras que se trata de un error, contáctanos a la brevedad.',
            icon: (
              <svg viewBox="0 0 24 24" width="44" height="44" stroke="#D97706" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <line x1="4.93" y1="4.93" x2="19.07" y2="19.07"></line>
              </svg>
            )
          };
        case 'sin_moradores':
          return {
            title: 'Incidencia en Reparto',
            subheading: 'Sin Moradores en Domicilio',
            description: 'El repartidor se presentó en el domicilio de entrega pero no se obtuvieron respuestas de moradores para recepcionar el paquete.',
            actionTitle: 'Siguiente intento',
            actionDescription: 'Se efectuará un segundo intento de entrega durante el siguiente día hábil. Puedes consultar la evidencia fotográfica registrada por el transportista.',
            icon: (
              <svg viewBox="0 0 24 24" width="44" height="44" stroke="#D97706" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                <polyline points="9 22 9 12 15 12 15 22"></polyline>
                <line x1="12" y1="7" x2="12" y2="11"></line>
                <line x1="12" y1="15" x2="12.01" y2="15"></line>
              </svg>
            )
          };
        default:
          return {
            title: 'Incidencia en Tránsito',
            subheading: 'Observación en Ruta de Transporte',
            description: 'Tu envío presenta un inconveniente temporal durante su traslado interurbano. Nuestro equipo logístico está gestionando la contingencia para normalizar la ruta a la brevedad.',
            actionTitle: '¿Qué pasará con mi entrega?',
            actionDescription: 'El plazo de entrega podría sufrir una reprogramación menor. Puedes revisar el detalle de la incidencia en el historial o comunicarte con soporte.',
            icon: (
              <svg viewBox="0 0 24 24" width="44" height="44" stroke="#D97706" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                <line x1="12" y1="9" x2="12" y2="13"></line>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
            )
          };
      }
    }
    switch (activeStep) {
      case 0:
        return {
          title: 'Solicitud Creada',
          subheading: 'Registro Digital Completado',
          description: 'La orden de flete fue generada de manera digital por el remitente. El paquete se encuentra a la espera de ser recepcionado o recolectado por Starken.',
          actionTitle: '¿Qué significa esto?',
          actionDescription: 'La etiqueta ya cuenta con su código asignado. El seguimiento comenzará a registrar avances físicos en cuanto recibamos el bulto en nuestras instalaciones.',
          icon: (
            <svg viewBox="0 0 24 24" width="44" height="44" stroke="currentColor" strokeWidth="1.8" fill="none">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="12" y1="18" x2="12" y2="12"></line>
              <line x1="9" y1="15" x2="15" y2="15"></line>
            </svg>
          )
        };
      case 1:
        return {
          title: 'Recibido por Starken',
          subheading: 'Ingreso a Red de Distribución',
          description: 'El paquete ingresó físicamente a nuestra sucursal de origen, donde fue pesado, medido y clasificado para su traslado.',
          actionTitle: 'Siguientes Pasos',
          actionDescription: 'Tu encomienda será consolidada y despachada en el próximo transporte de ruta disponible hacia el centro regional correspondiente.',
          icon: (
            <svg viewBox="0 0 24 24" width="44" height="44" stroke="currentColor" strokeWidth="1.8" fill="none">
              <polyline points="22 12 16 12 14 15 10 15 8 12 2 12"></polyline>
              <path d="M5.45 5.11L2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"></path>
            </svg>
          )
        };
      case 2:
        return {
          title: 'En tránsito',
          subheading: 'En Ruta Interurbana',
          description: 'Tu encomienda viaja de forma segura en uno de nuestros vehículos de carga pesada hacia la comuna o ciudad de destino.',
          actionTitle: '¿Cuándo llegará?',
          actionDescription: 'Puedes revisar la fecha estimada de entrega en la tarjeta de datos. La información se actualizará al arribar al centro de distribución local.',
          icon: (
            <svg viewBox="0 0 24 24" width="44" height="44" stroke="currentColor" strokeWidth="1.8" fill="none">
              <rect x="1" y="3" width="15" height="13"></rect>
              <polygon points="16 8 20 8 23 11 23 16 16 16 16 8"></polygon>
              <circle cx="5.5" cy="18.5" r="2.5"></circle>
              <circle cx="18.5" cy="18.5" r="2.5"></circle>
            </svg>
          )
        };
      case 3:
        return {
          title: 'En sucursal destino',
          subheading: 'Disponible para Retiro o Despacho',
          description: 'La encomienda ya arribó a las instalaciones locales de Starken. Si elegiste entrega en agencia, ya puedes pasar por ella.',
          actionTitle: 'Retiro en Sucursal',
          actionDescription: 'Preséntate con tu cédula de identidad y el número de OF. Si tu despacho es a domicilio, se programará la salida a reparto a la brevedad.',
          icon: (
            <svg viewBox="0 0 24 24" width="44" height="44" stroke="currentColor" strokeWidth="1.8" fill="none">
              <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
              <polyline points="9 22 9 12 15 12 15 22"></polyline>
            </svg>
          )
        };
      case 4:
        return {
          title: 'En reparto',
          subheading: 'Entrega a Domicilio en Curso',
          description: 'El paquete fue cargado en el vehículo de reparto urbano y se encuentra en viaje hacia la dirección registrada.',
          actionTitle: 'Información del Reparto',
          actionDescription: 'Las entregas se efectúan en horario abierto durante la jornada. Procura que un adulto esté disponible para firmar la recepción.',
          icon: (
            <svg viewBox="0 0 24 24" width="44" height="44" stroke="currentColor" strokeWidth="1.8" fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"></path>
              <path d="M14 9h4l3 3.5v4.5a1 1 0 0 1-1 1h-2"></path>
              <circle cx="7" cy="18" r="2"></circle>
              <circle cx="16" cy="18" r="2"></circle>
              <path d="M6 9h4v4H6z"></path>
            </svg>
          )
        };
      case 5:
      default:
        return {
          title: 'Entregado',
          subheading: 'Recepción Confirmada',
          description: 'El paquete fue entregado al destinatario en su domicilio o retirado conforme en la sucursal de destino.',
          actionTitle: 'No he recibido mi envío',
          actionDescription: 'Si figura como entregado y no lo tienes, consulta con familiares, vecinos o conserjería. Si no logras ubicarlo, contáctanos de inmediato.',
          icon: (
            <svg viewBox="0 0 24 24" width="44" height="44" stroke="currentColor" strokeWidth="1.8" fill="none">
              <circle cx="12" cy="7" r="4"></circle>
              <path d="M5.5 21v-2a4 4 0 0 1 4-4h5a4 4 0 0 1 4 4v2"></path>
              <rect x="9" y="16" width="6" height="5" rx="1"></rect>
            </svg>
          )
        };
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(window.location.href);
    alert('Enlace de seguimiento copiado al portapapeles.');
  };

  const formatDeliveryInfo = (info) => {
    if (!info) return '';
    const target = 'Sucursal Concepción Centro';
    if (info.includes(target)) {
      const parts = info.split(target);
      return (
        <>
          {parts[0]}
          <strong>{target}</strong>
          {parts[1]}
        </>
      );
    }
    return info;
  };

  return (
    <div 
      className="seguimiento-wrapper bg-[#fafafa] flex-1 pb-8 md:pb-10 font-nunito text-[#303030] w-full flex flex-col" 
      style={{ '--primary-color': '#009D4E', '--primary-hover': '#008542', '--primary-light': '#e6f7ed', ...(isInsideDashboard ? { minHeight: 'auto', background: 'transparent', padding: '0 0 40px 0' } : {}) }}
    >
      <div 
        className="max-w-[1200px] w-full mx-auto px-5 pt-5 pb-5 md:pt-10 md:pb-6 flex flex-col gap-6 box-border" 
        style={isInsideDashboard ? { padding: '20px 0', maxWidth: '100%' } : undefined}
      >
        {/* Top Area: Grid in desktop (2 columns if trackingData exists, 60/40 for 888 contact incident), 1 column in mobile */}
        <div className={`grid grid-cols-1 ${trackingData ? (trackingData.isContactIncident ? 'md:grid-cols-[6fr_4fr]' : 'md:grid-cols-2') : ''} gap-6 w-full items-stretch`}>
          {/* Search Header area */}
          <div className="bg-white p-6 rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] border border-black/[0.05] w-full min-w-0 box-border flex flex-col justify-center gap-3.5 order-1 md:order-2">
            <label className="font-din text-[24px] font-semibold text-[#303030]">Realiza seguimiento en línea</label>
            <div className="flex flex-col gap-2">
              <div className="flex items-center bg-[#f5f5f5] h-12 rounded-full pl-5 pr-4 w-full border border-transparent transition-all duration-300 box-border focus-within:bg-white focus-within:border-[#009D4E] focus-within:ring-4 focus-within:ring-primary-light">
                <input 
                  type="text" 
                  placeholder="Ingresa tu número de orden de flete (OF)" 
                  className="flex-1 min-w-0 bg-transparent border-none outline-none font-nunito text-[15px] text-[#303030] h-full placeholder:text-[#94A3B8] placeholder:font-medium"
                  value={trackingInput}
                  maxLength={12}
                  onChange={(e) => setTrackingInput(e.target.value.replace(/[^0-9]/g, ''))}
                  onKeyDown={handleKeyPress}
                />
                <div className="flex items-center gap-4 shrink-0">
                  {trackingInput.length > 0 && (
                    <button 
                      className="bg-none border-none cursor-pointer flex items-center justify-center p-0 transition-transform duration-200 hover:scale-110" 
                      onClick={() => setTrackingInput('')}
                      aria-label="Borrar"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 stroke-[#94A3B8]">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                      </svg>
                    </button>
                  )}
                  <button 
                    className="bg-none border-none cursor-pointer flex items-center justify-center p-0 transition-transform duration-200 hover:scale-110" 
                    onClick={handleSearch}
                    aria-label="Buscar"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 stroke-[#009D4E]">
                      <circle cx="11" cy="11" r="8"></circle>
                      <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                    </svg>
                  </button>
                </div>
              </div>
              
              <div className={`flex items-center gap-1.5 md:gap-2 text-[13px] md:text-[14px] text-[#505050] pl-1 md:pl-3 ${trackingData?.isContactIncident ? 'whitespace-normal leading-snug' : 'whitespace-nowrap'}`}>
                <span>¿No sabes cuál es el número de orden de flete?</span>
                <button 
                  className="bg-transparent border-none p-0 cursor-pointer flex items-center justify-center shrink-0 transition-transform duration-200 hover:scale-115" 
                  onClick={() => setShowTooltip(true)}
                  title="Ver dónde encontrar mi número de envío"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="#FF8400" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-[18px] h-[18px] md:w-[20px] md:h-[20px]">
                    <circle cx="12" cy="12" r="10"></circle>
                    <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
                    <line x1="12" y1="17" x2="12.01" y2="17"></line>
                  </svg>
                </button>
              </div>
            </div>
          </div>

          {/* Top Left Column (Desktop) / Second (Mobile): Status details card or Contact Incident card (888) */}
          {trackingData && (
            trackingData.isContactIncident ? (
              <div
                ref={statusCardRef}
                className="bg-white p-6 rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] border border-black/[0.05] w-full flex-1 flex flex-col justify-center gap-4 order-2 md:order-1 text-left box-border"
              >
                {/* Top Header Title with OF Number */}
                <div className="flex items-center justify-between gap-2 border-b-[1.5px] border-[#f3f4f6] pb-3">
                  <div className="flex items-center gap-2 font-din text-[18px] md:text-[20px] font-bold text-[#009D4E]">
                    <span>Orden de flete N° {trackingData.ofNumber}</span>
                    <button
                      onClick={() => handleCopyOf(trackingData.ofNumber)}
                      className="bg-transparent border-none p-1 text-[#009D4E] hover:text-[#008542] flex items-center justify-center cursor-pointer transition-all duration-200 active:scale-90"
                      title="Copiar número de flete"
                    >
                      {copiedOf ? (
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="stroke-[#009D4E] animate-[fadeIn_0.2s_ease-out]">
                          <polyline points="20 6 9 17 4 12"></polyline>
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="stroke-[#009D4E]">
                          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="flex flex-col gap-2 flex-1">
                    <h2 className="font-din text-[16px] md:text-[18px] font-bold text-[#303030] m-0">
                      Información importante sobre tu envío
                    </h2>
                    <p className="font-nunito text-[14px] md:text-[16px] text-[#505050] m-0 leading-snug">
                      Para obtener más detalles sobre su estado, te invitamos a comunicarte con nuestro equipo de atención al cliente.
                    </p>
                    <p className="font-nunito text-[14px] md:text-[16px] text-[#505050] m-0 leading-snug">
                      ¡Estaremos encantados de ayudarte!
                    </p>
                  </div>

                  <button
                    type="button"
                    className="bg-[#009D4E] hover:bg-[#008542] active:scale-95 text-white font-nunito font-bold text-[14px] px-8 py-3 rounded-full md:rounded-[7px] transition-all duration-200 shadow-[0_2px_8px_rgba(0,157,78,0.25)] w-full sm:w-auto flex items-center justify-center shrink-0 border-none cursor-pointer"
                  >
                    Hablemos
                  </button>
                </div>
              </div>
            ) : (
            <div ref={statusCardRef} className={`${trackingData.hasIncident ? 'bg-amber-50/80 border-amber-200' : 'bg-primary-light border-[#009D4E]/20'} border p-4 md:p-6 rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] w-full flex-1 flex flex-col justify-center items-center text-center gap-2.5 md:gap-4 order-2 md:order-1`}>
              
              {/* Top Slot: Status Message (Large & Bold) */}
              <h2 className={`font-din text-xl md:text-2xl font-bold ${trackingData.hasIncident ? 'text-[#B45309]' : 'text-[#009D4E]'} text-center flex items-center justify-center gap-2`}>
                <span>{trackingData.statusMessage}</span>
              </h2>

              {/* Symmetrical divider */}
              <div className={`w-full border-b ${trackingData.hasIncident ? 'border-amber-200' : 'border-[#009D4E]/10'} my-0.5`}></div>

              {/* Middle Slot: Freight Order Number with Copy Button */}
              <div className="flex flex-col items-center justify-center w-full">
                <div className={`flex items-center justify-center gap-2 ${trackingData.hasIncident ? 'text-[#B45309]' : 'text-[#009D4E]'} font-nunito font-semibold text-[14px] md:text-[16px] mb-1 md:mb-2`}>
                  <span>Número orden de flete N° {trackingData.ofNumber}</span>
                  <button 
                    onClick={() => handleCopyOf(trackingData.ofNumber)}
                    className={`bg-transparent border-none p-1 ${trackingData.hasIncident ? 'text-[#B45309] hover:text-amber-800' : 'text-[#009D4E] hover:text-[#008542]'} flex items-center justify-center cursor-pointer transition-all duration-200 active:scale-90`}
                    title="Copiar número de flete"
                  >
                    {copiedOf ? (
                      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className={`${trackingData.hasIncident ? 'stroke-[#D97706]' : 'stroke-[#009D4E]'} animate-[fadeIn_0.2s_ease-out]`}>
                        <polyline points="20 6 9 17 4 12"></polyline>
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={trackingData.hasIncident ? 'stroke-[#D97706]' : 'stroke-[#009D4E]'}>
                        <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                      </svg>
                    )}
                  </button>
                </div>
                
                {/* Secondary details in #505050 */}
                <p className="font-nunito text-[14px] md:text-[16px] text-[#505050] font-normal mb-1">
                  Envío a <strong className={trackingData.hasIncident ? 'text-[#B45309] font-semibold' : 'text-[#009D4E] font-semibold'}>{trackingData.destination}</strong>
                </p>
                <p className="text-[14px] text-[#505050] m-0 font-medium">
                  {formatDeliveryInfo(trackingData.deliveryInfo)}
                </p>
              </div>

            </div>
            )
          )}
        </div>

          {/* OF Help Modal */}
          {showTooltip && (
            <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[10000] flex items-center justify-center animate-[fadeIn_0.2s_ease-out]" onClick={() => setShowTooltip(false)}>
              <div className="bg-white w-[95%] max-w-[420px] rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.15)] overflow-hidden relative border border-black/5 animate-[slideUp_0.3s_cubic-bezier(0.16,1,0.3,1)]" onClick={(e) => e.stopPropagation()}>
                
                {/* Header Title bar */}
                <div className="pt-5 pb-3 px-6 bg-white flex justify-between items-center">
                  <h3 className="m-0 font-din text-[18px] font-bold text-[#303030]">¿Dónde encuentro mi número de orden?</h3>
                  <button className="bg-transparent border-none text-[#009D4E] hover:text-[#008542] text-xl font-bold cursor-pointer transition-transform duration-200 hover:scale-115 flex items-center justify-center" onClick={() => setShowTooltip(false)}>
                    ×
                  </button>
                </div>
                {/* Padded Horizontal Separator */}
                <div className="mx-6 border-b border-[#f0f0f0]"></div>

                {/* Modal Body */}
                <div className="p-6 flex flex-col items-center gap-5">
                  {/* Indicative Image */}
                  <img 
                    src="/comprobante-of.png" 
                    alt="Ubicación de Orden de Flete en el Comprobante" 
                    className="w-full rounded-lg object-cover border border-[#e5e7eb] aspect-[4/3] shadow-[0_2px_8px_rgba(0,0,0,0.04)]" 
                  />

                  <div className="text-left w-full">
                    <p className="text-[14px] md:text-[16px] leading-[1.5] text-[#505050] m-0 text-left">
                      La Orden de Flete (OF) es un <strong>código único para cada envío</strong> que está compuesto por <strong>9 a 12 dígitos</strong>. Este número puedes encontrarlo en la parte de descripción del comprobante que te damos cuando envías algo con nosotros y por eso es importante que no lo pierdas.
                    </p>
                  </div>

                  {/* Action button */}
                  <div className="flex w-full justify-center mt-1">
                    <button 
                      className="bg-transparent text-[#009D4E] border border-[#009D4E] py-2.5 px-6 rounded-full text-[14px] md:text-[16px] font-semibold cursor-pointer transition-all duration-200 hover:bg-[#009D4E]/5 w-[240px] md:w-auto text-center"
                      onClick={() => alert('¡Próximamente: Recuperar Orden de Flete!')}
                    >
                      Recuperar mi Orden de Flete
                    </button>
                  </div>
                </div>

              </div>
            </div>
          )}

        {/* Tracking Results */}
        {trackingData ? (
          trackingData.isContactIncident ? (
            <div className="w-full animate-[fadeIn_0.3s_ease-out]">
              <div className="relative overflow-hidden rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] border border-black/[0.05] bg-[#00964E] text-white flex items-center min-h-[115px] md:min-h-[125px] px-5 md:px-6 py-4 transition-all duration-300 w-full">
                <div className="absolute right-0 top-0 bottom-0 h-full w-[62%] sm:w-[58%] md:w-[350px] overflow-hidden pointer-events-none select-none flex items-center justify-end">
                  <img 
                    src="/banner-campana-starken.jpg" 
                    alt="Starken - Tu forma de enviar" 
                    className="h-full w-full object-cover object-right"
                    style={{
                      WebkitMaskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.5) 15%, black 35%, black 100%)',
                      maskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.5) 15%, black 35%, black 100%)'
                    }}
                  />
                </div>
                <div className="flex flex-col justify-center z-10 relative max-w-[56%] sm:max-w-[58%] md:w-full md:max-w-[calc(100%-360px)]">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="font-din text-base md:text-lg font-extrabold tracking-wide text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
                        Starken
                      </span>
                      <span className="bg-white/20 text-[10.5px] font-bold px-2.5 py-0.5 rounded-full backdrop-blur-sm tracking-wide text-white border border-white/20 shadow-sm whitespace-nowrap">
                        Tu forma de enviar
                      </span>
                    </div>
                    <p className="font-nunito text-[14px] md:text-[16px] text-white font-medium m-0 leading-snug drop-shadow-[0_1px_3px_rgba(0,0,0,0.35)]">
                      Envíos rápidos, seguros y a todo Chile con la mayor cobertura y seguimiento en tiempo real.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ) : (
          <div className="flex flex-col gap-6 w-full animate-[fadeIn_0.3s_ease-out]">
            {/* Combined Stepper & detailed timeline card */}
            <div className="bg-white pt-6 px-6 pb-4 rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] border border-black/[0.05] w-full box-border relative flex flex-col gap-6">
              {/* Card Header Title */}
              <div className="flex justify-between items-center border-b-[1.5px] border-[#f3f4f6] pb-3">
                <h3 className="font-din text-[16px] md:text-[18px] font-bold text-[#303030] m-0">Seguimiento</h3>
                <button 
                  className="bg-none border-none text-[#009D4E] hover:text-[#008542] text-[14px] font-semibold cursor-pointer flex items-center justify-center gap-1.5 transition-colors duration-200" 
                  onClick={copyToClipboard}
                >
                  <svg 
                    viewBox="0 0 24 24" 
                    width="16" 
                    height="16" 
                    stroke="currentColor" 
                    strokeWidth="2.5" 
                    fill="none" 
                    strokeLinecap="round" 
                    strokeLinejoin="round"
                  >
                    <circle cx="18" cy="5" r="3"></circle>
                    <circle cx="6" cy="12" r="3"></circle>
                    <circle cx="18" cy="19" r="3"></circle>
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"></line>
                    <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"></line>
                  </svg>
                  Compartir seguimiento
                </button>
              </div>

              {/* Stepper container */}
              <div className="relative w-full pt-1.5 pb-2">
                <div className={`absolute top-[24px] ${trackingData.isInternational ? 'left-[6.25%] right-[6.25%]' : 'left-[8%] right-[8%]'} h-0.5 bg-[#eaeaea] z-10 hidden md:block`}>
                  <div 
                    className="h-full bg-primary transition-[width] duration-400 ease" 
                    style={{ width: `${(trackingData.activeStep / (steps.length - 1)) * 100}%` }}
                  />
                </div>
                
                <div className="flex flex-col md:flex-row md:justify-between gap-[28px] md:gap-0 relative z-20">
                  {steps.map((step, idx) => {
                    const isSuperado = idx < trackingData.activeStep;
                    const isActive = idx === trackingData.activeStep;
                    const isCompletedOrActive = idx <= trackingData.activeStep;
                    const isIncidentStep = trackingData.hasIncident && idx === trackingData.activeStep;
                    
                    return (
                      <div key={idx} className={`w-full ${trackingData.isInternational ? 'md:w-[12.5%] md:px-1' : 'md:w-[14%]'} flex flex-row md:flex-col items-center text-left md:text-center gap-4 md:gap-2.5 relative`}>
                        {idx < steps.length - 1 && (
                          <div className={`absolute left-[4px] md:left-[18px] top-[10px] md:top-[18px] h-[calc(100%+28px)] md:h-[56px] w-[2px] md:hidden ${
                            idx < trackingData.activeStep 
                              ? (trackingData.hasIncident && idx + 1 === trackingData.activeStep ? 'bg-[#D97706]' : 'bg-primary') 
                              : 'bg-[#eaeaea]'
                          }`} />
                        )}
                        <div className="flex justify-start md:justify-center items-center relative z-20">
                          {isIncidentStep ? (
                            <div className="relative flex items-center justify-center">
                              {/* Outer pulsing ring that radiates without making the circle transparent */}
                              <span className="absolute -inset-1 rounded-full bg-amber-500/30 animate-ping"></span>
                              {/* Solid opaque white circle to completely cover background line */}
                              <div className="w-2.5 h-2.5 md:w-9 md:h-9 rounded-full border-2 border-[#D97706] bg-white text-[#D97706] shadow-[0_0_0_4px_rgba(217,119,6,0.2)] md:scale-105 flex items-center justify-center relative z-10">
                                <div className="hidden md:flex items-center justify-center">
                                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                    <circle cx="12" cy="12" r="10"></circle>
                                    <line x1="12" y1="8" x2="12" y2="12"></line>
                                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                                  </svg>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className={`w-2.5 h-2.5 md:w-9 md:h-9 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                              isSuperado 
                                ? 'bg-primary border-primary text-white' 
                                : isActive 
                                  ? 'bg-white border-[#FF8400] text-[#FF8400] md:shadow-[0_0_0_4px_rgba(255,132,0,0.15)] shadow-[0_0_0_3px_rgba(255,132,0,0.15)] md:scale-105' 
                                  : 'bg-white border-[#d1d5db] text-[#94A3B8]'
                            }`}>
                              {isSuperado ? (
                                <div className="hidden md:flex items-center justify-center">
                                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                                    <polyline points="20 6 9 17 4 12"></polyline>
                                  </svg>
                                </div>
                              ) : (
                                <div className="hidden md:flex items-center justify-center">
                                  {renderStepIcon(step.icon)}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                        <span className={`text-[14px] leading-[1.3] transition-colors duration-300 relative z-10 flex flex-col ${
                          isIncidentStep
                            ? 'text-[#B45309] font-bold'
                            : isCompletedOrActive 
                              ? 'text-[#303030] font-semibold' 
                              : 'text-[#94A3B8] font-medium'
                        }`}>
                          <span>{step.label}</span>
                          {isIncidentStep ? (
                            <span className="text-[10px] font-bold mt-0.5 md:text-center text-left text-[#D97706]">
                              Con incidencia
                            </span>
                          ) : step.sublabel && (
                            <span className={`text-[10px] font-bold mt-0.5 md:text-center text-left ${
                              isCompletedOrActive ? 'text-[#009D4E]' : 'text-[#94A3B8]'
                            }`}>
                              {step.sublabel}
                            </span>
                          )}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Collapsible Detailed Timeline section wrapper (ONLY for incidents) */}
              {trackingData.hasIncident && (
                <div className="flex flex-col">
                  <div className={`border-t border-[#f0f0f0] pt-4 flex flex-row justify-start items-center transition-all duration-300 ${isTimelineExpanded ? 'pb-4' : 'pb-0'}`}>
                    <button 
                      className="bg-transparent border-none py-2 flex items-center justify-center gap-1.5 font-nunito text-[14px] font-semibold text-[#B45309] hover:text-amber-800 cursor-pointer transition-colors duration-200"
                      onClick={() => setIsTimelineExpanded(!isTimelineExpanded)}
                    >
                      <span className="relative flex h-2.5 w-2.5 mr-0.5">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#D97706]"></span>
                      </span>
                      <svg 
                        className={`transition-transform duration-300 ${isTimelineExpanded ? 'rotate-180' : ''} text-[#D97706]`}
                        viewBox="0 0 24 24" 
                        width="18" 
                        height="18" 
                        stroke="currentColor" 
                        strokeWidth="2.5" 
                        fill="none"
                      >
                        <polyline points="6 9 12 15 18 9"></polyline>
                      </svg>
                      <span>Detalle del seguimiento (Incidencia)</span>
                    </button>
                  </div>

                  {/* Collapsible events list container */}
                  <div className={`transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden ${isTimelineExpanded ? 'max-h-[600px] opacity-100 translate-y-0 border-t border-[#f0f0f0] pt-4' : 'max-h-0 opacity-0 -translate-y-2'}`}>
                    <div className="relative pl-3">
                      <div className="flex flex-col gap-6 relative">
                        <div className="absolute top-[38px] bottom-[10px] left-[16px] w-0.5 bg-[#eaeaea]"></div>
                        {trackingData.timeline.map((day, dIdx) => (
                          <div key={dIdx} className="flex flex-col gap-3 relative z-10">
                            <p className="text-[16px] font-bold text-[#303030] m-0 pl-[48px]">{day.date}</p>
                            
                            <div className="flex flex-col gap-3">
                              {day.events.map((evt, eIdx) => (
                                <div key={eIdx} className={`flex items-center text-[16px] transition-all ${evt.isIncident ? 'text-[#B45309] font-semibold bg-amber-50/80 p-2.5 rounded-lg -ml-1 border border-amber-200' : 'text-[#505050]'}`}>
                                  <div className="w-8 flex justify-center items-center relative">
                                    {evt.isIncident ? (
                                      <div className="relative flex items-center justify-center">
                                        <span className="animate-ping absolute inline-flex h-4 w-4 rounded-full bg-amber-400 opacity-75"></span>
                                        <span className="relative inline-flex rounded-full h-3 w-3 bg-[#D97706] border-2 border-white shadow-[0_0_8px_rgba(217,119,6,0.6)]"></span>
                                      </div>
                                    ) : (
                                      <div className={`w-2 h-2 rounded-full border-2 border-white transition-all ${
                                        dIdx === 0 && eIdx === 0 
                                          ? 'bg-primary shadow-[0_0_0_3px_var(--primary-light)]' 
                                          : 'bg-[#cbd5e1] shadow-[0_0_0_2px_#e2e8f0]'
                                      }`}></div>
                                    )}
                                  </div>
                                  <div className={`w-[50px] font-semibold ml-4 ${evt.isIncident ? 'text-[#B45309]' : 'text-[#303030]'}`}>{evt.time}</div>
                                  <div className="mx-2.5 text-[#eaeaea]">|</div>
                                  <div className={`flex-1 font-medium ${evt.isIncident ? 'text-[#B45309] font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2.5' : ''}`}>
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      {evt.isIncident && (
                                        <span className="bg-[#D97706] text-white text-[10px] font-bold px-1.5 py-0.5 rounded tracking-wide uppercase shrink-0">Incidencia</span>
                                      )}
                                      <span>{evt.description}</span>
                                    </div>
                                    {evt.hasEvidence && (
                                      <button
                                        onClick={() => setShowIncidentEvidenceModal(true)}
                                        className="bg-[#D97706] hover:bg-[#B45309] text-white text-[14px] font-bold py-1.5 px-3.5 rounded-full md:rounded-[7px] flex items-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer shrink-0 border-none self-start sm:self-center"
                                        title="Ver reporte y fotografía del repartidor"
                                      >
                                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                          <polyline points="14 2 14 8 20 8"></polyline>
                                          <line x1="16" y1="13" x2="8" y2="13"></line>
                                          <line x1="16" y1="17" x2="8" y2="17"></line>
                                          <line x1="10" y1="9" x2="8" y2="9"></line>
                                        </svg>
                                        <span>Ver evidencia</span>
                                      </button>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Promo & Auth Action Banners (Positioned between Seguimiento and Datos de tu orden de flete) */}
            <div className={`grid grid-cols-1 ${!isLoggedIn ? 'md:grid-cols-2' : 'grid-cols-1'} gap-6 w-full items-stretch`}>
              {/* Left Card: Starken Brand & Campaign Banner */}
              <div className="relative overflow-hidden rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] border border-black/[0.05] bg-[#00964E] text-white flex items-center min-h-[115px] md:min-h-[125px] px-5 md:px-6 py-4 transition-all duration-300">
                {/* Full-height background image on the right, seamlessly masked on the left so there is no edge cut */}
                <div className={`absolute right-0 top-0 bottom-0 h-full ${isLoggedIn ? 'w-[62%] sm:w-[58%] md:w-[350px]' : 'w-[62%] sm:w-[58%] md:w-[55%]'} overflow-hidden pointer-events-none select-none flex items-center justify-end`}>
                  <img 
                    src="/banner-campana-starken.jpg" 
                    alt="Starken - Tu forma de enviar" 
                    className="h-full w-full object-cover object-right"
                    style={{
                      WebkitMaskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.5) 15%, black 35%, black 100%)',
                      maskImage: 'linear-gradient(to right, transparent 0%, rgba(0,0,0,0.5) 15%, black 35%, black 100%)'
                    }}
                  />
                </div>

                {/* Left Text Content */}
                <div className={`flex flex-col justify-center z-10 relative ${isLoggedIn ? 'max-w-[56%] sm:max-w-[58%] md:w-full md:max-w-[calc(100%-360px)]' : 'max-w-[56%] sm:max-w-[58%] md:max-w-[54%]'}`}>
                  {isLoggedIn ? (
                    <div className="flex flex-col md:flex-row md:items-center gap-1.5 md:gap-4 flex-wrap">
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-din text-base md:text-lg font-extrabold tracking-wide text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
                          Starken
                        </span>
                        <span className="bg-white/20 text-[10.5px] font-bold px-2.5 py-0.5 rounded-full backdrop-blur-sm tracking-wide text-white border border-white/20 shadow-sm whitespace-nowrap">
                          Tu forma de enviar
                        </span>
                      </div>
                      <p className="font-nunito text-[14px] md:text-[16px] text-white font-medium m-0 leading-snug drop-shadow-[0_1px_3px_rgba(0,0,0,0.35)]">
                        Envíos rápidos, seguros y a todo Chile con la mayor cobertura y seguimiento en tiempo real.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="font-din text-base md:text-lg font-extrabold tracking-wide text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
                          Starken
                        </span>
                        <span className="bg-white/20 text-[10.5px] font-bold px-2 py-0.5 rounded-full backdrop-blur-sm tracking-wide text-white border border-white/20 shadow-sm whitespace-nowrap">
                          Tu forma de enviar
                        </span>
                      </div>
                      <p className="font-nunito text-[14px] md:text-[16px] text-white font-medium m-0 leading-snug drop-shadow-[0_1px_3px_rgba(0,0,0,0.35)]">
                        Llega más lejos con la red de envíos más confiable y moderna de Chile.
                      </p>
                    </>
                  )}
                </div>
              </div>

              {/* Right Card: Login invitation banner for invoice & details (ONLY when !isLoggedIn) */}
              {!isLoggedIn && (
                <div className="bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] border border-black/[0.05] p-4 md:p-5 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 min-h-[115px] md:min-h-[125px] w-full box-border hover:border-primary/30 transition-all duration-300">
                  <div className="flex items-center gap-3.5 md:gap-4 min-w-0">
                    <img 
                      src="/icono-3d-documento.jpg" 
                      alt="Boleta y detalles del envío" 
                      className="w-16 h-16 md:w-[74px] md:h-[74px] shrink-0 object-contain drop-shadow-sm select-none mix-blend-multiply"
                    />
                    <div className="flex flex-col justify-center min-w-0">
                      <h4 className="font-din text-[16px] md:text-[18px] font-bold text-[#303030] m-0 mb-0.5 md:truncate">
                        Revisa tu boleta y detalles
                      </h4>
                      <p className="font-nunito text-[14px] md:text-[16px] text-[#505050] font-medium m-0 leading-snug">
                        Inicia sesión para revisar tu boleta<br />
                        y el detalle completo de tu envío.
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={() => navigate('/login', { state: { from: location.pathname + location.search } })}
                    className="bg-primary hover:bg-primary-hover active:scale-95 text-white font-nunito font-bold text-[14px] px-4 md:px-5 py-2.5 md:py-3 rounded-full md:rounded-[7px] transition-all duration-200 shadow-[0_2px_8px_rgba(2,158,71,0.25)] w-full md:w-auto flex items-center justify-center gap-1.5 shrink-0 border-none cursor-pointer"
                    title="Iniciar sesión en Starken"
                  >
                    <span>Iniciar sesión</span>
                    <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14"></path>
                      <path d="m12 5 7 7-7 7"></path>
                    </svg>
                  </button>
                </div>
              )}
            </div>

            {/* Flete Card Info & Actions combined */}
            <div className="bg-white p-6 rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] border border-black/[0.05] w-full box-border flex flex-col gap-5">
              <div className="flex justify-between items-center border-b-[1.5px] border-[#f3f4f6] pb-3">
                <h3 className="font-din text-[16px] md:text-[18px] font-bold text-[#303030] m-0">Datos de tu orden de flete</h3>
                {trackingData.paymentStatus === 'Pagado' && (
                  <button 
                    onClick={() => {
                      if (isLoggedIn) {
                        triggerDownloadNotification();
                      } else {
                        navigate('/login', { state: { from: location.pathname + location.search } });
                      }
                    }}
                    className="bg-transparent border-none flex items-center gap-1.5 text-[#009D4E] hover:text-[#008542] font-semibold text-[13px] cursor-pointer transition-colors duration-200"
                    title="Descargar comprobante de envío"
                  >
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="stroke-[#009D4E]">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
                      <polyline points="7 10 12 15 17 10"></polyline>
                      <line x1="12" y1="15" x2="12" y2="3"></line>
                    </svg>
                    <span>Descargar Boleta</span>
                  </button>
                )}
              </div>
              {/* Details grid taking the full layout */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-x-12">
                <div className="flex flex-col gap-3.5">
                  <div className="flex items-start text-[14px] md:text-[16px] leading-[1.4] gap-2">
                    <span className="text-[#505050] font-medium w-[110px] md:w-[125px] shrink-0">Destino</span>
                    {renderDeliveryAddress(trackingData.deliveryAddress)}
                  </div>
                  <div className="flex items-start text-[14px] md:text-[16px] leading-[1.4] gap-2">
                    <span className="text-[#505050] font-medium w-[110px] md:w-[125px] shrink-0">Estado de pago</span>
                    <span className={`font-bold text-left ${trackingData.paymentStatus === 'Pagado' ? 'text-[#009D4E]' : 'text-[#FF8400]'}`}>{trackingData.paymentStatus}</span>
                  </div>
                  <div className="flex items-start text-[14px] md:text-[16px] leading-[1.4] gap-2">
                    <span className="text-[#505050] font-medium w-[110px] md:w-[125px] shrink-0">Remitente</span>
                    {renderNameWithToggle(trackingData.emisor.firstName, trackingData.emisor.lastName, showEmisorLastName, setShowEmisorLastName)}
                  </div>
                </div>
                
                <div className="flex flex-col gap-3.5">
                  <div className="flex items-start text-[14px] md:text-[16px] leading-[1.4] gap-2">
                    <span className="text-[#505050] font-medium w-[110px] md:w-[125px] shrink-0">Origen</span>
                    <span className="text-[#303030] font-semibold text-left">{trackingData.origin}</span>
                  </div>
                  <div className="flex items-start text-[14px] md:text-[16px] leading-[1.4] gap-2">
                    <span className="text-[#505050] font-medium w-[110px] md:w-[125px] shrink-0">Destinatario</span>
                    {renderNameWithToggle(trackingData.destinatario.firstName, trackingData.destinatario.lastName, showDestinatarioLastName, setShowDestinatarioLastName)}
                  </div>
                </div>
              </div>

              {/* Bottom Actions wrapper to match the top card padding layout */}
              {(isLoggedIn || trackingData.paymentStatus === 'Por pagar' || trackingData.status === 'entregado') && (
                <div className="flex flex-col">
                  {/* Bottom Actions Footer: Horizontal Row */}
                  <div className={`border-t border-[#f0f0f0] pt-4 flex ${trackingData.paymentStatus === 'Por pagar' ? 'flex-col md:flex-row items-stretch md:items-center' : 'flex-row items-center'} justify-between w-full text-[14px] font-semibold transition-all duration-300 gap-3 ${isOfEvaluationExpanded ? 'pb-4' : 'pb-0'}`}>
                    
                    {/* Collapsible toggle for evaluation */}
                    {isLoggedIn ? (
                      <button 
                        onClick={() => setIsOfEvaluationExpanded(!isOfEvaluationExpanded)}
                        className="bg-transparent border-none py-1 flex items-start gap-1.5 cursor-pointer text-[#009D4E] hover:text-[#008542] text-[14px] font-semibold text-left"
                      >
                        <svg 
                          viewBox="0 0 24 24" 
                          width="16" 
                          height="16" 
                          fill="none" 
                          stroke="currentColor" 
                          strokeWidth="2.5" 
                          strokeLinecap="round" 
                          strokeLinejoin="round"
                          className={`stroke-[#009D4E] shrink-0 mt-0.5 transition-transform duration-300 ${isOfEvaluationExpanded ? 'rotate-180' : ''}`}
                        >
                          <polyline points="6 9 12 15 18 9"></polyline>
                        </svg>
                        <span className="leading-[1.2] text-left">Evalúa la información de tu OF</span>
                      </button>
                    ) : (
                      <div className="hidden md:block" />
                    )}

                    {/* Ver evidencia de entrega as text link (ONLY when entregado) OR Pagar tu envío as orange button */}
                    {trackingData.paymentStatus === 'Por pagar' ? (
                      <button
                        onClick={() => handlePayment(trackingData.ofNumber)}
                        className="bg-[#FF8400] hover:bg-[#e07500] text-white py-2.5 md:py-2 px-5 rounded-full text-[14px] font-bold transition-all duration-200 shadow-md cursor-pointer w-full md:w-auto md:ml-auto flex items-center justify-center gap-1.5 active:scale-95 border-none"
                      >
                        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="stroke-white">
                          <rect x="2" y="4" width="20" height="16" rx="2" ry="2"></rect>
                          <line x1="12" y1="18" x2="12.01" y2="18"></line>
                        </svg>
                        Pagar tu envío
                      </button>
                    ) : trackingData.status === 'entregado' ? (
                      <button 
                        onClick={() => setShowEvidenceModal(true)}
                        className="bg-transparent border-none py-1 flex items-start gap-1.5 cursor-pointer text-[#009D4E] hover:text-[#008542] text-[14px] font-semibold text-right justify-end ml-auto"
                      >
                        <span className="leading-[1.2] text-right">Ver evidencia de entrega</span>
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="stroke-[#009D4E] shrink-0 mt-0.5">
                          <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z"></path>
                          <polyline points="14 2 14 8 20 8"></polyline>
                          <line x1="16" y1="13" x2="8" y2="13"></line>
                          <line x1="16" y1="17" x2="8" y2="17"></line>
                          <line x1="10" y1="9" x2="8" y2="9"></line>
                        </svg>
                      </button>
                    ) : null}
                  </div>

                  {/* Collapsible Evaluation survey box */}
                  {isLoggedIn && (
                    <div className={`transition-all duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] overflow-hidden ${isOfEvaluationExpanded ? 'max-h-[200px] opacity-100 translate-y-0 border-t border-[#f0f0f0] pt-4' : 'max-h-0 opacity-0 -translate-y-2'}`}>
                      <div className="flex flex-col gap-3 items-center text-center">
                        <p className="text-[14px] md:text-[16px] font-semibold text-[#505050] m-0">¿Qué tan útil y correcta te resultó la información de tu orden de flete?</p>
                        <div className="flex gap-4 my-1">
                          {['😠', '🙁', '😐', '🙂', '😃'].map((emoji, idx) => (
                            <button 
                              key={idx} 
                              onClick={() => {
                                alert('¡Gracias por evaluar la información de tu orden!');
                                setIsOfEvaluationExpanded(false);
                              }}
                              className="text-3xl hover:scale-125 active:scale-95 transition-all duration-200 bg-transparent border-none cursor-pointer w-12 h-12 flex items-center justify-center rounded-full hover:bg-primary/10 select-none overflow-visible leading-none"
                            >
                              {emoji}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          )
        ) : (
          <div className="bg-white py-15 px-10 rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.06)] border border-black/[0.05] w-full box-border text-center text-[#94A3B8] text-sm flex flex-col items-center gap-3.5">
            <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="#94A3B8" strokeWidth="1.5">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <p>Ingresa un número de orden para ver el estado de tu envío.</p>
          </div>
        )}
      </div>

      {/* Signature/Photo Evidence Modal */}
      {showEvidenceModal && trackingData.evidence && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[10000] flex items-center justify-center animate-[fadeIn_0.2s_ease-out]" onClick={() => setShowEvidenceModal(false)}>
          <div className="bg-white w-[90%] max-w-[420px] rounded-xl shadow-[0_20px_40px_rgba(0,0,0,0.15)] overflow-hidden animate-[slideUp_0.3s_cubic-bezier(0.16,1,0.3,1)] border border-black/5" onClick={(e) => e.stopPropagation()}>
            <div className="py-4 px-5 bg-[#f9fafb] border-b-[1.5px] border-[#f3f4f6] flex justify-between items-center">
              <h3 className="m-0 font-din text-[15px] font-bold text-[#303030]">Evidencia Digital de Entrega</h3>
              <button className="bg-none border-none text-2xl text-[#94A3B8] hover:text-[#303030] cursor-pointer" onClick={() => setShowEvidenceModal(false)}>×</button>
            </div>
            
            <div className="p-5 flex flex-col gap-3.5 text-[13px]">
              <div className="flex justify-between items-center">
                <span className="text-[#505050] font-medium">Recibido por:</span>
                <strong className="text-[#303030] font-semibold">{trackingData.evidence.recipientName}</strong>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#505050] font-medium">RUT:</span>
                <span className="text-[#303030] font-semibold">{trackingData.evidence.rut}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[#505050] font-medium">Fecha y Hora:</span>
                <span className="text-[#303030] font-semibold">{trackingData.evidence.date}</span>
              </div>

              <div className="flex flex-col gap-2 mt-2.5">
                <span className="text-[#505050] font-medium">Fotografía de Entrega:</span>
                <img src={trackingData.evidence.photoUrl} alt="Foto del paquete entregado" className="w-full h-40 object-cover rounded-md border border-[#e5e7eb]" />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Driver Ground Visit Incident Evidence Modal (6662 & 6664) */}
      {showIncidentEvidenceModal && trackingData?.incidentEvidence && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-[2px] z-[10000] flex items-center justify-center animate-[fadeIn_0.2s_ease-out]" onClick={() => setShowIncidentEvidenceModal(false)}>
          <div className="bg-white w-[92%] max-w-[440px] md:max-w-[520px] rounded-2xl shadow-[0_20px_40px_rgba(0,0,0,0.15)] overflow-hidden animate-[slideUp_0.3s_cubic-bezier(0.16,1,0.3,1)] border border-black/5" onClick={(e) => e.stopPropagation()}>
            
            {/* Header Title bar (White background) */}
            <div className="pt-5 pb-3 px-6 bg-white flex justify-between items-center">
              <h3 className="m-0 font-din text-[18px] font-bold text-[#303030]">Evidencia de Visita en Terreno</h3>
              <button 
                className="bg-transparent border-none text-[#94A3B8] hover:text-[#303030] text-2xl font-bold cursor-pointer transition-transform duration-200 hover:scale-115 flex items-center justify-center p-0 leading-none" 
                onClick={() => setShowIncidentEvidenceModal(false)}
              >
                ×
              </button>
            </div>
            {/* Padded Horizontal Separator */}
            <div className="mx-6 border-b border-[#f0f0f0]"></div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 flex flex-col gap-4 text-[14px] md:text-[16px]">
              
              {/* Photo Container */}
              <div className="relative rounded-xl overflow-hidden border border-[#e5e7eb] shadow-[0_2px_10px_rgba(0,0,0,0.06)] bg-slate-100">
                <img 
                  src={trackingData.incidentEvidence.photoUrl} 
                  alt="Registro fotográfico del domicilio" 
                  className="w-full h-48 sm:h-52 object-cover block"
                />
              </div>

              {/* Data Summary Grid with Address included */}
              <div className="flex flex-col gap-2.5 bg-[#fafafa] rounded-xl p-3.5 border border-[#eaeaea]">
                <div className="flex justify-between items-center text-[14px] md:text-[16px] gap-2">
                  <span className="text-[#505050] font-medium">Motivo informado:</span>
                  <span className="bg-amber-100 text-[#B45309] font-bold px-2.5 py-0.5 rounded-full text-[14px] shrink-0">
                    {trackingData.incidentEvidence.type}
                  </span>
                </div>
                <div className="flex justify-between items-start text-[14px] md:text-[16px] gap-3">
                  <span className="text-[#505050] font-medium shrink-0">Dirección:</span>
                  <span className="text-[#303030] font-semibold text-right">
                    {renderDeliveryAddress(trackingData.deliveryAddress)}
                  </span>
                </div>
                <div className="flex justify-between items-start text-[14px] md:text-[16px] gap-3">
                  <span className="text-[#505050] font-medium shrink-0">Fecha y hora de visita:</span>
                  <span className="text-[#303030] font-semibold text-right">{trackingData.incidentEvidence.date} - {trackingData.incidentEvidence.time} hrs</span>
                </div>
              </div>

              {/* Driver Indication Card (Selected option from driver app) */}
              <div className="bg-[#FAF8F5] border border-[#EADBCC] rounded-xl p-3.5 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 text-[14px] md:text-[16px] font-bold text-[#303030]">
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                      <circle cx="8.5" cy="7" r="4"></circle>
                      <polyline points="17 11 19 13 23 9"></polyline>
                    </svg>
                    <span>Indicación del repartidor</span>
                  </div>
                  <span className="text-[14px] font-semibold text-[#505050] bg-white border border-[#E7E5E4] px-2.5 py-0.5 rounded-md shrink-0">
                    Opción preseleccionada
                  </span>
                </div>
                <div className="flex items-center gap-2 bg-white border border-[#E5E7EB] rounded-lg px-3 py-2 text-[14px] md:text-[16px] font-semibold text-[#303030] shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                  <span className="w-2 h-2 rounded-full bg-[#029E47] shrink-0"></span>
                  <span>{trackingData.incidentEvidence.driverSelection || trackingData.incidentEvidence.driverComment || trackingData.incidentEvidence.type}</span>
                </div>
              </div>

              {/* Close Button */}
              <div className="flex justify-end mt-1">
                <button
                  className="w-full bg-[#029E47] hover:bg-[#017836] text-white py-2.5 px-6 rounded-full md:rounded-[7px] text-[14px] font-bold transition-all duration-200 cursor-pointer border-none shadow-sm active:scale-98 text-center"
                  onClick={() => setShowIncidentEvidenceModal(false)}
                >
                  Cerrar
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* Toast Notification for Download */}
      {showDownloadNotification && (
        <div className="fixed bottom-6 right-6 bg-[#029E47] text-white py-3.5 px-6 rounded-xl shadow-[0_10px_30px_rgba(2,158,71,0.3)] z-[10000] flex items-center gap-3 animate-[slideUp_0.3s_cubic-bezier(0.16,1,0.3,1)] border border-[#016E31]">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" className="stroke-white">
            <polyline points="20 6 9 17 4 12"></polyline>
          </svg>
          <span className="font-din font-bold text-[14px] tracking-wide">Documento descargado con éxito</span>
        </div>
      )}

      {/* Redirection to Payment Gateway Modal */}
      {isRedirectingToPayment && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[20000] flex flex-col items-center justify-center animate-[fadeIn_0.2s_ease-out]">
          <div className="bg-white p-8 rounded-2xl shadow-2xl flex flex-col items-center max-w-[340px] text-center gap-4 border border-black/5 animate-[scaleIn_0.3s_cubic-bezier(0.16,1,0.3,1)]">
            <div className="relative w-16 h-16 flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border-4 border-primary/10"></div>
              <div className="absolute inset-0 rounded-full border-4 border-[#029E47] border-t-transparent animate-spin"></div>
            </div>
            <div className="flex flex-col gap-1.5 mt-2">
              <h4 className="font-din font-bold text-lg text-[#303030]">Procesando Pago</h4>
              <p className="text-[13px] text-[#94A3B8] leading-relaxed">
                Redirigiendo a la pasarela de pago seguro. Por favor, no cierres esta ventana.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Seguimiento;
