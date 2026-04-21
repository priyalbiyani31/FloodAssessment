using FloodDamageAPI.Data;
using FloodDamageAPI.Models;
using Microsoft.AspNetCore.Mvc;

namespace FloodDamageAPI.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FarmController : ControllerBase
    {
        private readonly AppDbContext _context;

        public FarmController(AppDbContext context)
        {
            _context = context;
        }

        [HttpGet]
        public IActionResult GetAll()
        {
            var farms = _context.Farms
                .OrderByDescending(f => f.CreatedAt)
                .ToList();

            return Ok(farms);
        }

        [HttpPost]
        public IActionResult Create([FromBody] Farm farm)
        {
            if (string.IsNullOrWhiteSpace(farm.Address))
                return BadRequest("Address is required.");

            if (string.IsNullOrWhiteSpace(farm.Condition))
                return BadRequest("Condition is required.");

            if (farm.Chickens < 0)
                return BadRequest("Chicken count cannot be negative.");

            farm.CreatedAt = DateTime.UtcNow;
            farm.IsSynced = true;

            _context.Farms.Add(farm);
            _context.SaveChanges();

            return Ok(farm);
        }
    }
}