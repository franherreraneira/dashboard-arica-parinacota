const crossData = {
  "segments": [
    {
      "id": "activity",
      "label": "Actividad productiva principal"
    },
    {
      "id": "gender",
      "label": "Género"
    },
    {
      "id": "age",
      "label": "Tramo de edad"
    }
  ],
  "indicators": [
    {
      "id": "grid",
      "label": "Tiene acceso a red eléctrica pública",
      "detail": "Incluye conexiones estables y conexiones con cortes frecuentes."
    },
    {
      "id": "water",
      "label": "Experimentó escasez hídrica",
      "detail": "Incluye escasez ocasional, frecuente o permanente."
    },
    {
      "id": "losses",
      "label": "Tuvo pérdidas productivas significativas",
      "detail": "Respuestas afirmativas a la pregunta sobre pérdidas productivas en los últimos años."
    },
    {
      "id": "funding",
      "label": "Ha postulado a fondos públicos",
      "detail": "Incluye postulaciones con un proyecto activo y postulaciones pasadas."
    }
  ],
  "tables": {
    "activity": {
      "grid": [
        {
          "label": "Agricultura",
          "base": 22,
          "count": 8
        },
        {
          "label": "Otras actividades",
          "base": 20,
          "count": 15
        }
      ],
      "losses": [
        {
          "label": "Agricultura",
          "base": 22,
          "count": 17
        },
        {
          "label": "Otras actividades",
          "base": 20,
          "count": 9
        }
      ],
      "funding": [
        {
          "label": "Agricultura",
          "base": 22,
          "count": 13
        },
        {
          "label": "Otras actividades",
          "base": 20,
          "count": 10
        }
      ]
    },
    "gender": {
      "grid": [
        {
          "label": "Mujer",
          "base": 25,
          "count": 13
        },
        {
          "label": "Hombre",
          "base": 17,
          "count": 10
        }
      ],
      "losses": [
        {
          "label": "Mujer",
          "base": 25,
          "count": 15
        },
        {
          "label": "Hombre",
          "base": 17,
          "count": 11
        }
      ],
      "funding": [
        {
          "label": "Mujer",
          "base": 25,
          "count": 16
        },
        {
          "label": "Hombre",
          "base": 17,
          "count": 7
        }
      ]
    },
    "age": {
      "grid": [
        {
          "label": "Hasta 44 años",
          "base": 18,
          "count": 13
        },
        {
          "label": "45 años o más",
          "base": 24,
          "count": 10
        }
      ],
      "water": [
        {
          "label": "Hasta 44 años",
          "base": 18,
          "count": 5
        },
        {
          "label": "45 años o más",
          "base": 24,
          "count": 12
        }
      ],
      "losses": [
        {
          "label": "Hasta 44 años",
          "base": 18,
          "count": 10
        },
        {
          "label": "45 años o más",
          "base": 24,
          "count": 16
        }
      ],
      "funding": [
        {
          "label": "Hasta 44 años",
          "base": 18,
          "count": 7
        },
        {
          "label": "45 años o más",
          "base": 24,
          "count": 16
        }
      ]
    }
  }
};
